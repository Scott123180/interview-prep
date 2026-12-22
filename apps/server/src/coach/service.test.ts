import type { CoachEvent } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { type AiRuntime, createPromptLoader, type JobAi, type LlmConversation } from '../ai/index.ts';
import { BUILT_IN_CONTENT_DIR } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { createCoachService, type CoachServiceOptions } from './service.ts';

const tempDir = useTempDir();
const OFF = { plan: false, roles: null, sessions: false, inbox: false, stories: false };

/** A coach whose reply pieces wait for the test, so Stop lands mid-reply (FR-003). */
async function slowCoach(pieces: string[]) {
  const libraryDir = await tempDir();
  const gates: (() => void)[] = [];
  let closed = false;
  // Like a real process, a closed conversation never waits again.
  const wait = () => (closed ? Promise.resolve() : new Promise<void>((resolve) => gates.push(resolve)));
  const conversation: LlmConversation = {
    async *send() {
      for (const piece of pieces) {
        await wait();
        yield piece;
      }
      await wait();
    },
    close: async () => {
      closed = true;
      gates.splice(0).forEach((g) => g());
    },
  };
  const job = { openConversation: () => conversation, setting: async () => ({ provider: 'fake', model: 'x', effort: 'medium' }) } as unknown as JobAi;
  const ai = { forJob: () => job, prompts: createPromptLoader() } as unknown as AiRuntime;
  const coach = createCoachService({ content: { roots: () => ({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir }) }, ai, now: () => Date.parse('2026-12-22T10:00:00.000Z') } as unknown as CoachServiceOptions);
  const release = async (count: number) => {
    for (let i = 0; i < count; i += 1) {
      while (gates.length === 0) await new Promise((r) => setTimeout(r, 1));
      gates.shift()!();
    }
  };
  return { coach, release };
}

async function collect(events: AsyncIterable<CoachEvent>, seen: CoachEvent[]) {
  for await (const event of events) seen.push(event);
}

describe('coach Stop (FR-003)', () => {
  it('saves the text so far marked stopped', async () => {
    const { coach, release } = await slowCoach(['Start ', 'with ', 'stories.']);
    const { id, events } = await coach.start({ mode: 'ask', subject: null, sources: OFF, message: 'Plan my week' });
    const seen: CoachEvent[] = [];
    const done = collect(events, seen);
    await release(2);
    while (seen.filter((e) => e.type === 'text').length < 2) await new Promise((r) => setTimeout(r, 1));
    expect(coach.stop(id)).toEqual({ stopped: true });
    await done;
    expect(seen.at(-1)!.type).toBe('done');
    const view = await coach.get(id);
    expect(view.messages.at(-1)).toMatchObject({ who: 'coach', text: 'Start with', stopped: true });
    expect(view).toMatchObject({ busy: false, failure: null, canRetry: false });
  });

  it('saves nothing when no text arrived, and lets you send again', async () => {
    const { coach } = await slowCoach(['Never shown']);
    const { id, events } = await coach.start({ mode: 'ask', subject: null, sources: OFF, message: 'Plan my week' });
    const seen: CoachEvent[] = [];
    const done = collect(events, seen);
    while (seen.length === 0) await new Promise((r) => setTimeout(r, 1));
    expect(coach.stop(id)).toEqual({ stopped: true });
    await done;
    const view = await coach.get(id);
    expect(view.messages.map((m) => m.who)).toEqual(['you']);
    expect(coach.stop(id)).toEqual({ stopped: false });
  });
});
