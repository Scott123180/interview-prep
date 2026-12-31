import { describe, expect, it } from 'vitest';
import { AiFailure, createPromptLoader } from '../ai/index.ts';
import { createCoachHints, type HintStory, LIVE_HINT_PROMPT_ID } from './coachHints.ts';
import type { HintContext } from './liveSession.ts';

const context: HintContext = {
  number: 2,
  question: { id: 'q-2', title: 'Underperformer', text: 'Tell me about managing an underperformer.', followUps: [] },
  entries: [
    { speaker: 'interviewer', kind: 'question', question: 2, text: 'Tell me about managing an underperformer.' },
    { speaker: 'you', kind: 'answer', question: 2, text: 'I had an engineer missing pages.' },
    { speaker: 'interviewer', kind: 'follow-up', question: 2, text: 'What did you do about it?' },
  ],
  hints: [],
  elapsedMs: 125_400,
};

const story = (slug: string, extra: Partial<HintStory> = {}): HintStory => ({ slug, title: `Story ${slug}`, competencies: ['Performance'], result: '0 missed pages in 60 days', ...extra });

function coach(answer: unknown) {
  const requests: { promptId: string; prompt: string; system: string }[] = [];
  return {
    requests,
    complete: async <T,>(request: { promptId: string; prompt: string; system: string }): Promise<T> => {
      requests.push(request);
      if (answer instanceof AiFailure) throw answer;
      return answer as T;
    },
  };
}

const give = (job: ReturnType<typeof coach>, extra: Partial<Parameters<ReturnType<typeof createCoachHints>['give']>[0]> = {}) =>
  createCoachHints({ coach: job, prompts: createPromptLoader() }).give({ typeName: 'Behavioral', levelName: 'Senior EM', context, stories: [story('on-call')], auto: false, ...extra });

describe('a coach hint (029)', () => {
  it('asks the coach with the question, the latest interviewer words, the answers so far, the draft and the stories', async () => {
    const job = coach({ hint: 'Your on-call story fits.', story: 'on-call' });

    await give(job, { draft: 'We set up weekly one-on-ones' });

    const { promptId, prompt } = job.requests[0]!;
    expect(promptId).toBe(LIVE_HINT_PROMPT_ID);
    expect(prompt).toContain('Tell me about managing an underperformer.');
    expect(prompt).toContain('What did you do about it?');
    expect(prompt).toContain('I had an engineer missing pages.');
    expect(prompt).toContain('We set up weekly one-on-ones');
    expect(prompt).toContain('on-call · Story on-call · Performance · Result: 0 missed pages in 60 days');
  });

  it('returns the hint with the question, the time and the story it names', async () => {
    const hint = await give(coach({ hint: 'Your on-call story fits.', story: 'on-call' }), { auto: true });

    expect(hint).toEqual({ question: 2, atMs: 125_400, text: 'Your on-call story fits.', story: { slug: 'on-call', title: 'Story on-call' }, auto: true });
  });

  it('drops a story that was not listed, and reads an empty story as none', async () => {
    expect((await give(coach({ hint: 'Say the result.', story: 'made-up' }))).story).toBeNull();
    expect((await give(coach({ hint: 'Say the result.', story: '' }))).story).toBeNull();
  });

  it('cuts a long hint at a word boundary', async () => {
    const hint = await give(coach({ hint: 'word '.repeat(200), story: '' }));
    expect(hint.text.length).toBeLessThanOrEqual(600);
    expect(hint.text.endsWith('…')).toBe(true);
  });

  it('cuts the draft and lists at most 40 stories, most recently rehearsed first', async () => {
    const job = coach({ hint: 'Fine.', story: '' });
    const stories = Array.from({ length: 45 }, (_, i) => story(`s${i}`, { lastRehearsed: i === 44 ? '2026-12-30' : null }));

    await give(job, { draft: 'x'.repeat(5000), stories });

    const prompt = job.requests[0]!.prompt;
    expect(prompt).not.toContain('x'.repeat(4001));
    expect(prompt.indexOf('s44 ·')).toBeLessThan(prompt.indexOf('s0 ·'));
    expect(prompt).not.toContain('s40 ·');
  });

  it('says so when there are no stories, answers or draft', async () => {
    const job = coach({ hint: 'Start with the situation.', story: '' });

    await give(job, { context: { ...context, entries: context.entries.slice(0, 1) }, stories: [] });

    expect(job.requests[0]!.prompt).toContain('(no stories in the story bank)');
    expect(job.requests[0]!.prompt).toContain('(nothing yet)');
  });

  it('tells the coach a rehearsal is about its story', async () => {
    const job = coach({ hint: 'Tell it.', story: 'on-call' });
    await give(job, { rehearsal: true });
    expect(job.requests[0]!.prompt).toMatch(/rehearsing the story below/);
  });

  it('lets a failed request fail', async () => {
    await expect(give(coach(new AiFailure('timeout', 'fake', 'slow')))).rejects.toMatchObject({ kind: 'timeout' });
  });
});
