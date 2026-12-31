import { describe, expect, it } from 'vitest';
import { createFakeStt, timedWords } from './fake.ts';

const AUDIO = new Uint8Array([1, 2, 3]);

describe('fake speech to text', () => {
  it('is ready in test mode and never starts anything', async () => {
    expect(await createFakeStt().status()).toMatchObject({ state: 'ready', message: 'Ready (test mode)', available: true });
  });

  it('reports scripted download progress in the downloading state (025)', async () => {
    expect((await createFakeStt({ state: 'downloading' }).status()).download).toEqual({ receivedMb: 120, totalMb: 480 });
    expect((await createFakeStt().status()).download).toBeUndefined();
  });

  it('answers the scripted transcripts in order, the last one repeating', async () => {
    const stt = createFakeStt({ transcripts: [{ text: 'first answer' }, { text: 'second answer' }] });
    expect((await stt.transcribe(AUDIO)).text).toBe('first answer');
    expect((await stt.transcribe(AUDIO)).text).toBe('second answer');
    expect((await stt.transcribe(AUDIO)).text).toBe('second answer');
    expect(stt.calls).toEqual([3, 3, 3]);
  });

  it('times each word and turns "--" into a long pause', () => {
    const { text, words } = timedWords('Um, we -- shipped it.');
    expect(text).toBe('Um, we shipped it.');
    expect(words.map((w) => w.word)).toEqual(['Um,', 'we', 'shipped', 'it.']);
    expect(words[2]!.start - words[1]!.end).toBeGreaterThanOrEqual(2);
    expect(words[1]!.start - words[0]!.end).toBeLessThan(2);
  });

  it('fails with a scripted kind', async () => {
    const stt = createFakeStt({ transcripts: [{ fail: 'crashed' }, { text: 'ok' }] });
    await expect(stt.transcribe(AUDIO)).rejects.toMatchObject({ kind: 'crashed' });
    expect((await stt.transcribe(AUDIO)).text).toBe('ok');
  });

  it('can report a scripted state', async () => {
    expect(await createFakeStt({ state: 'not_installed' }).status()).toMatchObject({ state: 'not_installed', available: false, command: expect.any(String) });
  });
});
