import type { AnswerNote, SessionView } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { AiFailure, createPromptLoader } from '../ai/index.ts';
import { ANSWER_NOTE_PROMPT_ID, createAnswerNotes } from './answerNotes.ts';
import type { ContentFacts } from './context.ts';
import { ANSWER_1, ANSWER_1B, ANSWER_2, rubric, sessionView } from './testing.ts';

const content: ContentFacts = {
  rubrics: [rubric()],
  questionsById: new Map(),
  scale: { tracks: { em: { name: 'EM', levels: [{ id: 'senior_em', name: 'Senior EM', summary: 'S' }] }, ic: { name: 'IC', levels: [] } } },
};
const running = (overrides: Partial<SessionView> = {}) => sessionView({ status: 'active', setup: { ...sessionView().setup, feedback: 'after-each' }, ...overrides });

type Reply = { score: number; note: string } | AiFailure;

function setup(view: SessionView, replies: Reply[]) {
  const calls: { promptId: string; system: string; prompt: string }[] = [];
  const saved: AnswerNote[] = [];
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  const gate = { hold: false };
  const grader = {
    complete: async <T,>(request: { promptId: string; system: string; prompt: string }): Promise<T> => {
      calls.push(request);
      if (gate.hold) await held;
      const reply = replies.shift()!;
      if (reply instanceof AiFailure) throw reply;
      return reply as T;
    },
  };
  const practice = {
    get: async () => ({ ...view, answerNotes: [...(view.answerNotes ?? []), ...saved] }),
    saveAnswerNote: async (_id: string, note: AnswerNote) => {
      saved.push(note);
      return { ...view, answerNotes: [...saved] };
    },
  };
  const notes = createAnswerNotes({ content: () => content, grader, prompts: createPromptLoader(), practice });
  return { notes, calls, saved, gate, release: () => release() };
}

const refusal = async (promise: Promise<unknown>) => promise.then(() => undefined, (error: unknown) => error as { code: string; message: string });

describe('a note after an answer (029)', () => {
  it('grades the answer against the rubric with the question transcript up to that answer only', async () => {
    const { notes, calls } = setup(running(), [{ score: 3, note: 'Clear situation; say the result.' }]);

    await notes.note('s', 1);

    const { promptId, prompt } = calls[0]!;
    expect(promptId).toBe(ANSWER_NOTE_PROMPT_ID);
    expect(prompt).toContain('Structure (STAR)');
    expect(prompt).toContain('Expected at Senior EM: Crisp STAR across teams.');
    expect(prompt).toContain(ANSWER_1);
    expect(prompt).not.toContain(ANSWER_1B);
    expect(prompt).not.toContain(ANSWER_2);
    expect(prompt).toContain('Managing an underperformer');
  });

  it('saves the note with the answer and question numbers', async () => {
    const { notes, saved } = setup(running(), [{ score: 4, note: 'Good result.' }]);

    const result = await notes.note('s', 3);

    expect(result.note).toEqual({ answer: 3, question: 2, score: 4, text: 'Good result.' });
    expect(saved).toEqual([result.note]);
    expect(result.session.answerNotes).toEqual([result.note]);
  });

  it('cuts a long note at a word boundary', async () => {
    const { notes } = setup(running(), [{ score: 2, note: 'word '.repeat(100) }]);
    const { note } = await notes.note('s', 1);
    expect(note.text.length).toBeLessThanOrEqual(300);
    expect(note.text.endsWith('…')).toBe(true);
  });

  it('asks once more after an unusable answer, then fails', async () => {
    const again = setup(running(), [new AiFailure('invalid_output', 'fake', 'prose'), { score: 3, note: 'Fine.' }]);
    expect((await again.notes.note('s', 1)).note.score).toBe(3);
    expect(again.calls).toHaveLength(2);

    const failing = setup(running(), [new AiFailure('invalid_output', 'fake', 'prose'), new AiFailure('invalid_output', 'fake', 'prose')]);
    expect(await refusal(failing.notes.note('s', 1))).toMatchObject({ code: 'ai_failed' });
    expect(failing.saved).toEqual([]);
  });

  it('shares one grader call between concurrent requests, and returns a saved note without one', async () => {
    const { notes, calls, gate, release } = setup(running(), [{ score: 3, note: 'Fine.' }]);
    gate.hold = true;

    const first = notes.note('s', 1);
    const second = notes.note('s', 1);
    release();

    expect((await first).note).toEqual((await second).note);
    expect(calls).toHaveLength(1);
    gate.hold = false;
    expect((await notes.note('s', 1)).note.score).toBe(3);
    expect(calls).toHaveLength(1);
  });

  it('refuses a note without the after-each timing, for a missing answer, a small-talk reply or an ended session', async () => {
    const smallTalk = running({ transcript: [{ speaker: 'interviewer', kind: 'small-talk', question: 0, text: 'Hi!' }, { speaker: 'you', kind: 'answer', question: 0, text: 'Hello.' }, ...sessionView().transcript] });
    const cases: [SessionView, number, RegExp][] = [
      [sessionView({ status: 'active' }), 1, /after each answer/i],
      [running(), 9, /no answer 9/],
      [smallTalk, 1, /small talk/i],
      [running({ status: 'completed' }), 1, /ended/],
    ];
    for (const [view, answer, message] of cases) {
      const { notes, calls } = setup(view, []);
      expect(await refusal(notes.note('s', answer))).toMatchObject({ code: 'note_refused', message: expect.stringMatching(message) });
      expect(calls).toHaveLength(0);
    }
  });
});
