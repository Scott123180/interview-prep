import { type AnswerNote, ANSWER_NOTE_MAX, AnswerNoteGradeSchema, cutText, type SessionView, type TranscriptEntry } from '@interview-prep/shared';
import { isAiFailure, type JobAi, type PromptLoader } from '../ai/index.ts';
import { PracticeError, type PracticeService } from '../practice/index.ts';
import { type ContentFacts, gradingContext } from './context.ts';
import { entriesText, rubricText } from './graderPrompts.ts';

/** A note after each answer (029): one grader request against the session's rubric (D-474). */
export const ANSWER_NOTE_PROMPT_ID = 'grader/answer-note';
const SYSTEM_PROMPT_ID = 'grader/answer-note-system';
/** The same limit as a grade (D-094): at high effort a note may take a while; nothing waits for it. */
const NOTE_TIMEOUT_MS = 300_000;

export interface AnswerNotesDeps {
  content: () => ContentFacts;
  grader: Pick<JobAi, 'complete'>;
  prompts: PromptLoader;
  practice: Pick<PracticeService, 'get' | 'saveAnswerNote'>;
}

interface Target {
  answer: number;
  question: number;
  title: string;
  /** The question's transcript up to and including the answer. */
  entries: TranscriptEntry[];
}

const refused = (message: string) => new PracticeError('note_refused', message, 409);

/** The answer a note is about; refused when it cannot get a note (FR-011). */
function targetOf(view: SessionView, answer: number): Target {
  if (view.setup.feedback !== 'after-each') throw refused('Notes after each answer are only for sessions with that feedback timing.');
  if (view.status !== 'active') throw refused('The interview has ended; your report covers this answer.');
  const at = view.transcript.map((e, i) => (e.speaker === 'you' ? i : -1)).filter((i) => i >= 0)[answer - 1];
  const entry = at === undefined ? undefined : view.transcript[at];
  if (at === undefined || entry?.question == null) throw refused(`There is no answer ${answer} in this session.`);
  if (entry.question === 0) throw refused('Small talk replies get no note.');
  const question = entry.question;
  const title = view.questions[question - 1]?.title ?? `Question ${question}`;
  return { answer, question, title, entries: view.transcript.slice(0, at + 1).filter((e) => e.question === question) };
}

/** Notes after each answer: graded once per answer, shared by concurrent requests, saved with the session (FR-005 to FR-011). */
export function createAnswerNotes(deps: AnswerNotesDeps) {
  const pending = new Map<string, Promise<{ note: AnswerNote; session: SessionView }>>();

  async function ask(request: { system: string; prompt: string }) {
    const call = () => deps.grader.complete({ promptId: ANSWER_NOTE_PROMPT_ID, ...request, schema: AnswerNoteGradeSchema, timeoutMs: NOTE_TIMEOUT_MS });
    try {
      return await call();
    } catch (error) {
      // An unusable answer is asked for once more, as for the report (026, D-442).
      if (!isAiFailure(error) || error.kind !== 'invalid_output') throw error;
      return call();
    }
  }

  async function produce(view: SessionView, target: Target): Promise<{ note: AnswerNote; session: SessionView }> {
    const ctx = gradingContext(view, deps.content());
    if (!ctx.rubric) throw new PracticeError('no_rubric', `No rubric grades ${view.labels.type} interviews. Add one in rubrics/ in your library.`, 409);
    const [system, prompt] = await Promise.all([
      deps.prompts.render(SYSTEM_PROMPT_ID),
      deps.prompts.render(ANSWER_NOTE_PROMPT_ID, { type_name: view.labels.type, level_name: ctx.level.name, rubric: rubricText(ctx.rubric, ctx.level), question: target.title, transcript: entriesText(target.entries), answer_number: String(target.answer) }),
    ]);
    try {
      const graded = await ask({ system, prompt });
      const note: AnswerNote = { answer: target.answer, question: target.question, score: graded.score, text: cutText(graded.note, ANSWER_NOTE_MAX) };
      return { note, session: await deps.practice.saveAnswerNote(view.id, note) };
    } catch (error) {
      if (isAiFailure(error)) throw new PracticeError('ai_failed', `The note could not be written: ${error.userMessage}`, 502);
      throw error;
    }
  }

  async function note(id: string, answer: number): Promise<{ note: AnswerNote; session: SessionView }> {
    const view = await deps.practice.get(id);
    const saved = view.answerNotes?.find((n) => n.answer === answer);
    if (saved) return { note: saved, session: view };
    const key = `${id}#${answer}`;
    const running = pending.get(key);
    if (running) return running;
    const promise = produce(view, targetOf(view, answer)).finally(() => pending.delete(key));
    pending.set(key, promise);
    return promise;
  }

  return { note };
}
