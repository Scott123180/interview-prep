import type { Rubric, SmallTalkGrade, TranscriptEntry } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { AiFailure, createPromptLoader } from '../ai/index.ts';
import { rateSmallTalk, smallTalkContext, smallTalkReport } from './smallTalk.ts';
import { rubric, sessionView, transcript } from './testing.ts';

const SMALL_TALK: TranscriptEntry[] = [
  { speaker: 'interviewer', kind: 'small-talk', question: 0, text: 'Hi! How has your week been?' },
  { speaker: 'you', kind: 'answer', question: 0, text: 'Busy but good, thanks. How about yours?' },
];
const smallTalkRubric: Rubric = rubric({
  id: 'small-talk',
  name: 'Small talk',
  categories: ['behavioral'],
  tracks: undefined,
  dimensions: [
    { id: 'warmth', name: 'Warmth and rapport', description: 'Friendly.', signals: ['Returns the greeting'] },
    { id: 'brevity', name: 'Brevity', description: 'Short.', signals: ['One or two sentences'] },
  ],
});
const view = sessionView({ transcript: [...SMALL_TALK, ...transcript], setup: { ...sessionView().setup, smallTalk: true } });
const answer: SmallTalkGrade = {
  dimensions: [{ id: 'brevity', score: 3, comment: 'A bit long.' }, { id: 'warmth', score: 4, comment: 'Friendly.' }, { id: 'made-up', score: 1, comment: 'x' }],
  summary: 'Easy and friendly.',
  tip: 'Keep it to two sentences.',
};
const prompts = createPromptLoader();

function grader(replies: (SmallTalkGrade | AiFailure)[]) {
  const calls: { promptId: string; system: string; prompt: string }[] = [];
  return {
    calls,
    complete: async <T,>(request: { promptId: string; system: string; prompt: string }): Promise<T> => {
      calls.push(request);
      const reply = replies.shift()!;
      if (reply instanceof AiFailure) throw reply;
      return reply as T;
    },
  };
}

describe('smallTalkContext', () => {
  it('takes the small-talk lines and the small-talk rubric', () => {
    expect(smallTalkContext(view, [rubric(), smallTalkRubric])).toEqual({ entries: SMALL_TALK, rubric: smallTalkRubric, personaName: 'Hiring manager' });
  });

  it('is undefined without a small-talk reply', () => {
    expect(smallTalkContext(sessionView(), [smallTalkRubric])).toBeUndefined();
    expect(smallTalkContext(sessionView({ transcript: [SMALL_TALK[0]!, ...transcript] }), [smallTalkRubric])).toBeUndefined();
  });

  it('has no rubric when the small-talk rubric is gone', () => {
    expect(smallTalkContext(view, [rubric()])?.rubric).toBeUndefined();
  });
});

describe('smallTalkReport', () => {
  it("keeps the rubric's dimensions in rubric order, averages them to one decimal and trims long text", () => {
    const report = smallTalkReport(smallTalkRubric, { ...answer, summary: 's'.repeat(700), tip: 't'.repeat(400) });

    expect(report).toEqual({
      rubric: { id: 'small-talk', name: 'Small talk' },
      rating: 3.5,
      dimensions: [{ id: 'warmth', name: 'Warmth and rapport', score: 4, comment: 'Friendly.' }, { id: 'brevity', name: 'Brevity', score: 3, comment: 'A bit long.' }],
      summary: 's'.repeat(600),
      tip: 't'.repeat(300),
    });
  });

  it('is a failure when the grade names none of the dimensions', () => {
    expect(smallTalkReport(smallTalkRubric, { ...answer, dimensions: [{ id: 'other', score: 3, comment: 'x' }] })).toEqual({ failure: "The rating named none of the small-talk rubric's dimensions." });
  });
});

describe('rateSmallTalk', () => {
  const ctx = smallTalkContext(view, [smallTalkRubric])!;

  it('sends the persona, the rubric and the small talk only, and returns the rating', async () => {
    const fake = grader([answer]);

    const rated = await rateSmallTalk(fake, prompts, ctx);

    expect(rated).toMatchObject({ rating: 3.5 });
    expect(fake.calls.map((c) => c.promptId)).toEqual(['grader/small-talk']);
    const { prompt } = fake.calls[0]!;
    for (const part of ['Hiring manager', 'warmth: Warmth and rapport', 'Returns the greeting', 'Interviewer: Hi! How has your week been?', 'Candidate: Busy but good']) expect(prompt).toContain(part);
    expect(prompt).not.toContain('on-call rotation');
  });

  it('asks once more after an unusable answer', async () => {
    const fake = grader([new AiFailure('invalid_output', 'fake', 'prose'), answer]);

    expect(await rateSmallTalk(fake, prompts, ctx)).toMatchObject({ rating: 3.5 });
    expect(fake.calls).toHaveLength(2);
  });

  it('turns a failure into the reason, never throwing', async () => {
    const fake = grader([new AiFailure('timeout', 'fake', 'slow')]);

    const rated = await rateSmallTalk(fake, prompts, ctx);

    expect(rated).toEqual({ failure: expect.stringContaining("didn't answer in time") });
  });

  it('says how to add the rubric when it is gone', async () => {
    expect(await rateSmallTalk(grader([]), prompts, { ...ctx, rubric: undefined })).toEqual({ failure: 'No small-talk rubric found. Add rubrics/small-talk.yaml to your library.' });
  });
});
