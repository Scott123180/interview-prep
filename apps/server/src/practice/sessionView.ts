import { coachHintFromFile, DEFAULT_CODING_CONFIG, designPhases, type InterviewFrontMatter, type PracticeSetup, problemView, type SessionView } from '@interview-prep/shared';
import type { ContentLibrary } from '../content/index.ts';
import { codingFromFile } from './codingRound.ts';
import type { StoredSession } from './store.ts';

/** Only interview sessions get a session view; the practice service refuses solo attempts first (036). */
type FrontMatter = InterviewFrontMatter;

/** The setup a session file records, in the shape Practice uses. */
function setupOf(fm: FrontMatter): PracticeSetup {
  const length: PracticeSetup['length'] = 'questions' in fm.length ? { kind: 'questions', count: fm.length.questions } : { kind: 'minutes', minutes: fm.length.minutes };
  const role = fm.role === undefined ? {} : { role: { slug: fm.role, ...(fm.round === undefined ? {} : { round: fm.round }) } };
  const answerBy = fm.answer_by === undefined ? {} : { answerBy: fm.answer_by };
  const voice = fm.interviewer_voice === undefined ? {} : { interviewerVoice: fm.interviewer_voice };
  const story = fm.story === undefined ? {} : { story: { slug: fm.story } };
  const loop = fm.loop === undefined ? {} : { loop: fm.loop };
  const smallTalk = fm.small_talk === undefined ? {} : { smallTalk: fm.small_talk };
  return { type: fm.type, level: fm.level, persona: fm.persona, pushback: fm.pushback, source: fm.source, length, feedback: fm.feedback, ...role, ...answerBy, ...voice, ...story, ...loop, ...smallTalk };
}

/** Display names for the type, level and persona; the id when one is gone from the content. */
function labelsOf(fm: FrontMatter, content: ContentLibrary): SessionView['labels'] {
  const snapshot = content.snapshot();
  const levels = [...snapshot.scale.tracks.em.levels, ...snapshot.scale.tracks.ic.levels];
  return {
    type: snapshot.taxonomy.categories.find((c) => c.id === fm.type)?.name ?? fm.type,
    level: levels.find((l) => l.id === fm.level)?.name ?? fm.level,
    persona: snapshot.personas.find((p) => p.id === fm.persona)?.name ?? fm.persona,
  };
}

const elapsedOf = (fm: FrontMatter) => (fm.ended === undefined ? 0 : Math.max(0, Date.parse(fm.ended) - Date.parse(fm.started) - fm.paused_ms));

/** A design round's phases, diagram text and notes as its files hold them (020); no suggestion survives. */
function designOf(fm: FrontMatter, setup: PracticeSetup, notes: string): SessionView['design'] {
  if (!fm.design) return undefined;
  const timeline = fm.design.timeline.map((t) => ({ phase: t.phase, atMs: t.at_ms }));
  const elapsed = Math.max(elapsedOf(fm), timeline.at(-1)!.atMs);
  return { phase: fm.design.phase, phases: designPhases(timeline, elapsed, setup.length), suggested: null, diagram: fm.design.diagram, notes };
}

/** A coding round's code, phases, hints and runs as its files hold them (021); the problem from the content, null when gone. */
function codingOf(fm: FrontMatter, setup: PracticeSetup, stored: StoredSession & { ok: true }, content: ContentLibrary): SessionView['coding'] {
  if (!fm.coding) return undefined;
  const question = fm.questions[0] === undefined ? undefined : content.getQuestion(fm.questions[0]);
  const problem = question?.coding ? problemView(question, question.coding) : null;
  return codingFromFile(fm.coding, { length: setup.length, elapsedMs: elapsedOf(fm), code: stored.code, problem, silenceMs: DEFAULT_CODING_CONFIG.silence_nudge_seconds * 1000 });
}

/** A session read back from its file (no live session): status `interrupted` without an end (FR-027). */
export function fileView(stored: StoredSession & { ok: true }, content: ContentLibrary): SessionView {
  const { entries, titles } = stored.record;
  const fm = stored.record.frontMatter as FrontMatter;
  const asked = fm.questions.length;
  const setup = setupOf(fm);
  const design = designOf(fm, setup, stored.notes);
  const coding = codingOf(fm, setup, stored, content);
  return {
    id: fm.id,
    file: stored.file,
    setup,
    labels: labelsOf(fm, content),
    ai: fm.ai,
    status: fm.status === 'active' ? 'interrupted' : fm.status,
    paused: false,
    phase: 'done',
    busy: false,
    followUpsAsked: 0,
    remainingMs: null,
    failure: null,
    questionNumber: asked,
    questionCount: asked,
    startedAt: fm.started,
    endedAt: fm.ended ?? null,
    elapsedMs: elapsedOf(fm),
    transcript: entries,
    questions: fm.questions.map((id, i) => ({ id, title: titles[i] ?? id })),
    scratchpad: stored.scratchpad,
    delivery: fm.delivery,
    timeToStart: fm.time_to_start,
    answerNotes: fm.answer_notes,
    coachHints: fm.coach_hints.map(coachHintFromFile),
    ...(design ? { design } : {}),
    ...(coding ? { coding } : {}),
  };
}
