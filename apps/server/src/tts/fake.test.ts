import { describe, expect, it } from 'vitest';
import { createFakeTts } from './fake.ts';

describe('fake text to speech', () => {
  it('lists the scripted voices and is ready', async () => {
    const tts = createFakeTts({ voices: ['en_US-lessac-medium', 'de_DE-thorsten-medium'] });
    expect((await tts.voices()).map((v) => [v.id, v.english])).toEqual([['de_DE-thorsten-medium', false], ['en_US-lessac-medium', true]]);
    expect((await tts.status()).state).toBe('ready');
  });

  it('answers a short silent WAV that grows with the words', async () => {
    const tts = createFakeTts({ voices: ['en_US-lessac-medium'] });
    const short = await tts.synthesize({ text: 'Hi.', voice: 'en_US-lessac-medium', speed: 1 });
    const long = await tts.synthesize({ text: 'one two three four five six seven eight', voice: 'en_US-lessac-medium', speed: 1 });
    expect(new TextDecoder().decode(short.slice(0, 4))).toBe('RIFF');
    expect(long.length).toBeGreaterThan(short.length);
    expect(tts.spoken).toEqual(['Hi.', 'one two three four five six seven eight']);
  });

  it('refuses a voice it does not have, and scripted failures', async () => {
    await expect(createFakeTts({ voices: [] }).synthesize({ text: 'Hi.', voice: 'x', speed: 1 })).rejects.toMatchObject({ kind: 'voice_missing' });
    await expect(createFakeTts({ voices: ['v'], fail: 'crashed' }).synthesize({ text: 'Hi.', voice: 'v', speed: 1 })).rejects.toMatchObject({ kind: 'crashed' });
  });

  it('a scripted state is reported and a download adds the voice', async () => {
    const tts = createFakeTts({ state: 'not_installed', voices: [] });
    expect(await tts.status()).toMatchObject({ state: 'not_installed', command: expect.any(String) });
    const progress: number[] = [];
    await tts.download('en_US-amy-medium', (n) => progress.push(n));
    expect((await tts.voices()).map((v) => v.id)).toEqual(['en_US-amy-medium']);
    expect(progress.length).toBeGreaterThan(0);
  });
});
