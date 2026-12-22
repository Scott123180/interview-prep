import { describe, expect, it } from 'vitest';
import { createSpeechQueue, type QueueState, type SpeechFetcher } from './queue.ts';
import { fakeOutput } from './testing.tsx';

const tick = () => new Promise((r) => setTimeout(r, 0));

function setup(fetcher?: SpeechFetcher) {
  const fake = fakeOutput();
  const asked: string[] = [];
  const states: QueueState[] = [];
  const idles: number[] = [];
  const queue = createSpeechQueue({
    output: fake.output,
    fetcher: fetcher ?? (async (text) => (asked.push(text), { ok: true, data: new Blob([text]) })),
    onChange: (s) => states.push(s),
    onIdle: () => idles.push(1),
  });
  return { queue, fake, asked, states, idles, last: () => states.at(-1)! };
}

describe('speech queue', () => {
  it('fetches every sentence at once and plays them in order', async () => {
    const { queue, fake, asked, last } = setup();
    queue.speak(['One.', 'Two.'], 'interviewer');
    await tick();
    expect(asked).toEqual(['One.', 'Two.']);
    expect(fake.log.plays).toBe(1);
    expect(last()).toMatchObject({ speaking: true, index: 0, total: 2 });
    fake.end();
    await tick();
    expect(fake.log.plays).toBe(2);
    expect(last()).toMatchObject({ index: 1 });
  });

  it('becomes idle after the last sentence and says so', async () => {
    const { queue, fake, idles, last } = setup();
    queue.speak(['One.'], 'coach');
    await tick();
    fake.end();
    await tick();
    expect(last()).toMatchObject({ speaking: false });
    expect(idles).toHaveLength(1);
  });

  it('add() appends to a running queue without restarting it', async () => {
    const { queue, fake, last } = setup();
    queue.add(['One.'], 'interviewer');
    await tick();
    queue.add(['Two.'], 'interviewer');
    expect(last()).toMatchObject({ total: 2, index: 0 });
    fake.end();
    await tick();
    expect(fake.log.plays).toBe(2);
  });

  it('stop() ends playback and drops the rest', async () => {
    const { queue, fake, last, idles } = setup();
    queue.speak(['One.', 'Two.'], 'interviewer');
    await tick();
    queue.stop();
    await tick();
    expect(fake.log.stops).toBe(1);
    expect(last()).toMatchObject({ speaking: false, total: 0 });
    expect(fake.log.plays).toBe(1);
    expect(idles).toHaveLength(1);
  });

  it('a new speak() replaces what was playing', async () => {
    const { queue, fake, asked } = setup();
    queue.speak(['Old one.', 'Old two.'], 'interviewer');
    await tick();
    queue.speak(['New.'], 'interviewer');
    await tick();
    fake.end();
    await tick();
    expect(asked).toEqual(['Old one.', 'Old two.', 'New.']);
    expect(fake.log.plays).toBe(2);
    expect(fake.playing()).toBe(false);
  });

  it('stops itself when another player takes the output', async () => {
    const { queue, fake, last } = setup();
    queue.speak(['One.', 'Two.'], 'coach');
    await tick();
    fake.output.play(new Blob());
    await tick();
    expect(last()).toMatchObject({ speaking: false });
  });

  it('reports a failed request and stops', async () => {
    const { queue, last } = setup(async () => ({ ok: false, error: { code: 'tts_failed', message: 'No English voice is installed.' } }));
    queue.speak(['One.'], 'interviewer');
    await tick();
    expect(last()).toMatchObject({ speaking: false, error: 'No English voice is installed.' });
  });

  it('reports a playback the browser blocked', async () => {
    const { queue, fake, last } = setup();
    queue.speak(['One.'], 'interviewer');
    await tick();
    fake.block();
    await tick();
    expect(last()).toMatchObject({ speaking: false, blocked: true });
  });
});
