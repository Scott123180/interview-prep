import type { CoachMessage } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createPromptLoader, type JobAi, type LlmConversation } from '../ai/index.ts';
import { createLive, replayText } from './live.ts';

/** A conversation whose pieces arrive when the test releases them, so Stop can land mid-reply. */
function slowJob() {
  const gates: (() => void)[] = [];
  let closed = 0;
  const conversation: LlmConversation = {
    async *send() {
      for (const piece of ['One ', 'two ', 'three.']) {
        await new Promise<void>((resolve) => gates.push(resolve));
        yield piece;
      }
    },
    close: async () => {
      closed += 1;
      gates.splice(0).forEach((g) => g());
    },
  };
  const job = { openConversation: () => conversation, complete: async () => undefined, setting: async () => ({ provider: 'fake', model: 'x', effort: 'low' }) } as unknown as JobAi;
  const next = async () => {
    while (gates.length === 0) await new Promise((r) => setTimeout(r, 1));
    gates.shift()!();
  };
  return { job, next, closed: () => closed };
}

const message = (who: CoachMessage['who'], text: string): CoachMessage => ({ who, at: '2026-12-22T10:00:00.000Z', text, stopped: false });

describe('coach live replies', () => {
  it('stops mid-reply, keeps the shown text and closes the process', async () => {
    const { job, next, closed } = slowJob();
    const live = createLive({ job, prompts: createPromptLoader() });
    const shown: string[] = [];
    Object.assign(live.state('c'), { busy: true, stop: false });
    const reply = live.reply('c', { mode: 'ask', history: [], context: '', message: 'Hi', onText: (t) => shown.push(t) });
    await next();
    await next();
    while (shown.length < 2) await new Promise((r) => setTimeout(r, 1));
    expect(live.stop('c')).toBe(true);
    expect(await reply).toEqual({ kind: 'stopped', text: 'One two' });
    expect(closed()).toBe(1);
    expect(live.state('c').conversation).toBeUndefined();
  });

  it('says there is nothing to stop when no reply runs', () => {
    const live = createLive({ job: slowJob().job, prompts: createPromptLoader() });
    expect(live.stop('c')).toBe(false);
  });

  it('replays only the newest messages that fit', () => {
    const messages = [message('you', 'a'.repeat(50)), message('coach', 'b'.repeat(20)), { ...message('you', 'c'), stopped: false }, { ...message('coach', 'partial'), stopped: true }];
    expect(replayText(messages, 70)).toBe(`Coach: ${'b'.repeat(20)}\n\nCandidate: c\n\nCoach: partial (stopped)`);
  });
});
