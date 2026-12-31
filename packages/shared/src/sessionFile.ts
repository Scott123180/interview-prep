import { z } from 'zod';
import { EntityIdSchema, LevelIdSchema } from './content.ts';
import { DeliveryEntrySchema, TimeToStartEntrySchema } from './delivery.ts';
import { CodingFrontMatterSchema } from './coding.ts';
import { DesignFrontMatterSchema } from './design.ts';
import { AnswerNoteFileSchema, CoachHintFileSchema } from './liveFeedback.ts';
import { SoloFrontMatterSchema } from './solo.ts';
import {
  AiUsedSchema,
  AnswerBySchema,
  FeedbackTimingSchema,
  LoopLinkSchema,
  PracticeSourceSchema,
  PushbackSchema,
  ROUND_MAX,
  QUESTION_COUNTS,
  SESSION_MINUTES,
  type TranscriptEntry,
} from './practiceApi.ts';

/** `sessions/<id>/session.md` (specs/006-text-mock-interview/contracts/files.md, D-082). */

export const FILE_SESSION_STATUSES = ['active', 'completed', 'ended-early'] as const;

const IsoTime = z.iso.datetime({ message: 'Use an ISO date and time, like 2026-12-21T09:30:00.000Z.' });

export const FileLengthSchema = z.union(
  [z.object({ questions: z.union(QUESTION_COUNTS.map((n) => z.literal(n))) }).strict(), z.object({ minutes: z.union(SESSION_MINUTES.map((n) => z.literal(n))) }).strict()],
  { error: 'Use { questions: 1 | 3 | 5 } or { minutes: 15 | 35 | 45 | 60 }.' },
);

/** Fields every interview session has; a solo attempt (036) has none of them (D-560). */
const INTERVIEW_FIELDS = ['persona', 'pushback', 'feedback', 'length', 'ai'] as const;

export const SessionFrontMatterSchema = z.object({
  id: EntityIdSchema,
  started: IsoTime,
  ended: IsoTime.optional(),
  status: z.enum(FILE_SESSION_STATUSES),
  type: EntityIdSchema,
  level: LevelIdSchema,
  persona: EntityIdSchema.optional(),
  pushback: PushbackSchema.optional(),
  feedback: FeedbackTimingSchema.optional(),
  length: FileLengthSchema.optional(),
  source: PracticeSourceSchema,
  ai: AiUsedSchema.optional(),
  paused_ms: z.number().int().min(0).default(0),
  questions: z.array(EntityIdSchema).default([]),
  /** The role the session was for and its round (011). */
  role: EntityIdSchema.optional(),
  round: z.string().trim().min(1).max(ROUND_MAX).optional(),
  /** The story a rehearsal tells (019). */
  story: EntityIdSchema.optional(),
  /** How the session was answered and the delivery of each voice answer (016). */
  answer_by: AnswerBySchema.optional(),
  /** The interviewer's turns were spoken (017). */
  interviewer_voice: z.boolean().optional(),
  delivery: z.array(DeliveryEntrySchema).default([]),
  /** Time to start answering, per answer (026). */
  time_to_start: z.array(TimeToStartEntrySchema).default([]),
  /** The phase timeline and diagram text of a system design session (020). */
  design: DesignFrontMatterSchema.optional(),
  /** The language, phases, hints, nudges and runs of a coding session (021). */
  coding: CodingFrontMatterSchema.optional(),
  /** The full loop this session is a round of (023). */
  loop: LoopLinkSchema.optional(),
  /** The session opened with small talk (028). */
  small_talk: z.boolean().optional(),
  /** Notes after each answer and coach hints (029); written only when non-empty. */
  answer_notes: z.array(AnswerNoteFileSchema).default([]),
  coach_hints: z.array(CoachHintFileSchema).default([]),
  /** A solo coding attempt (036): language, timer, time, runs, hints, result, review. */
  solo: SoloFrontMatterSchema.optional(),
}).superRefine((fm, ctx) => {
  if (fm.solo) return;
  for (const field of INTERVIEW_FIELDS) if (fm[field] === undefined) ctx.addIssue({ code: 'custom', path: [field], message: `Give the ${field} of the interview.` });
});
export type SessionFrontMatter = z.infer<typeof SessionFrontMatterSchema>;
/** An interview session's front matter: the interview fields are always there (D-560). */
export type InterviewFrontMatter = SessionFrontMatter & Required<Pick<SessionFrontMatter, (typeof INTERVIEW_FIELDS)[number]>>;
export const isInterviewFrontMatter = (fm: SessionFrontMatter): fm is InterviewFrontMatter => fm.solo === undefined && INTERVIEW_FIELDS.every((f) => fm[f] !== undefined);

const CLOSING = '## Closing';
const SMALL_TALK = '## Small talk';
const SECTION = /^## Question (\d+) · (.*)$/;
const LABEL = /^\*\*(Interviewer|Interviewer \(follow-up\)|You):\*\*(?: (.*))?$/;

const escapeLine = (line: string) => (/^(\\|#|\*\*)/.test(line) ? `\\${line}` : line);
const unescapeLine = (line: string) => (line.startsWith('\\') ? line.slice(1) : line);

function label(entry: TranscriptEntry): string {
  if (entry.speaker === 'you') return '**You:**';
  return entry.kind === 'follow-up' ? '**Interviewer (follow-up):**' : '**Interviewer:**';
}

/** The transcript as readable Markdown; `titles[n-1]` is question n's title. */
export function renderTranscript(typeName: string, entries: readonly TranscriptEntry[], titles: readonly string[]): string {
  const blocks = [`# ${typeName} mock interview`];
  let section: number | null | undefined;
  for (const entry of entries) {
    if (entry.question !== section) {
      section = entry.question;
      blocks.push(section === null ? CLOSING : section === 0 ? SMALL_TALK : `## Question ${section} · ${titles[section - 1] ?? `Question ${section}`}`);
    }
    blocks.push(`${label(entry)} ${entry.text.split('\n').map(escapeLine).join('\n')}`);
  }
  return `${blocks.join('\n\n')}\n`;
}

export type TranscriptParse = { ok: true; entries: TranscriptEntry[]; titles: string[] } | { ok: false; line: number; message: string };

class TranscriptError extends Error {
  readonly line: number;

  constructor(line: number, message: string) {
    super(message);
    this.line = line;
  }
}

interface ParseState {
  entries: TranscriptEntry[];
  titles: string[];
  section: number | null | undefined;
  open: { entry: Omit<TranscriptEntry, 'text'>; lines: string[]; line: number } | undefined;
}

function finish(state: ParseState): void {
  if (!state.open) return;
  const text = state.open.lines.join('\n').trim();
  if (!text) throw new TranscriptError(state.open.line, 'This message is empty.');
  state.entries.push({ ...state.open.entry, text } as TranscriptEntry);
  state.open = undefined;
}

function startEntry(state: ParseState, who: string, first: string, line: number): void {
  if (state.section === undefined) throw new TranscriptError(line, 'A message must be inside a "## Question N · title" or "## Closing" section.');
  const closing = state.section === null;
  if (closing && who !== 'Interviewer') throw new TranscriptError(line, 'The closing section holds only the interviewer\'s closing words.');
  if (state.section === 0 && who === 'Interviewer (follow-up)') throw new TranscriptError(line, 'The small talk section holds only **Interviewer:** and **You:** lines.');
  const kind = who === 'You' ? 'answer' : who === 'Interviewer' ? (closing ? 'closing' : state.section === 0 ? 'small-talk' : 'question') : 'follow-up';
  state.open = { entry: { speaker: who === 'You' ? 'you' : 'interviewer', kind, question: state.section }, lines: [unescapeLine(first)], line };
}

function startSection(state: ParseState, text: string, line: number): void {
  if (text === SMALL_TALK) {
    if (state.section !== undefined) throw new TranscriptError(line, '"## Small talk" may only be the first section.');
    state.section = 0;
    return;
  }
  if (text === CLOSING) {
    state.section = null;
    return;
  }
  const match = SECTION.exec(text);
  if (!match || Number(match[1]) !== state.titles.length + 1 || state.section === null) {
    throw new TranscriptError(line, `Expected "## Question ${state.titles.length + 1} · <title>" or "## Closing".`);
  }
  state.section = state.titles.length + 1;
  state.titles.push(match[2]!.trim());
}

function readLine(state: ParseState, text: string, line: number): void {
  if (text.startsWith('## ')) {
    finish(state);
    return startSection(state, text, line);
  }
  const speaker = LABEL.exec(text);
  if (speaker) {
    finish(state);
    return startEntry(state, speaker[1]!, speaker[2] ?? '', line);
  }
  if (state.open) return void state.open.lines.push(unescapeLine(text));
  if (text.trim() !== '' && !(line === 1 && text.startsWith('# '))) throw new TranscriptError(line, 'Text outside a message: start it with **Interviewer:** or **You:**.');
}

/** Read a transcript written by `renderTranscript` (or by hand in the same format). */
export function parseTranscript(body: string): TranscriptParse {
  const state: ParseState = { entries: [], titles: [], section: undefined, open: undefined };
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  try {
    lines.forEach((text, i) => readLine(state, text, i + 1));
    finish(state);
  } catch (error) {
    if (error instanceof TranscriptError) return { ok: false, line: error.line, message: error.message };
    throw error;
  }
  return { ok: true, entries: state.entries, titles: state.titles };
}
