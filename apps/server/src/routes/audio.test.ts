import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AudioDeletedSchema, SavedAudioSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { sessionMd } from '../history/testing.ts';
import { fakeAi, useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();
const ID = '2026-12-09-behavioral-hiring-manager';

async function setup() {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await mkdir(join(libraryDir, 'sessions', ID, 'audio'), { recursive: true });
  await writeFile(join(libraryDir, 'sessions', ID, 'session.md'), sessionMd({ id: ID, delivery: [{ answer: 1, audio: 'audio/answer-1.wav' }] }));
  await writeFile(join(libraryDir, 'sessions', ID, 'audio', 'answer-1.wav'), new Uint8Array([82, 73, 70, 70]));
  const content = await createContentLibrary({ builtInDir: join(dir, 'none'), libraryDir });
  return createApp({ env: {}, homeDir: dir, content, ai: await fakeAi() });
}

describe('saved audio routes', () => {
  it('serves a kept answer with its MIME type, and 404 for a bad name or missing file', async () => {
    const app = await setup();
    const res = await app.request(`/api/sessions/${ID}/audio/answer-1.wav`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('audio/wav');
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([82, 73, 70, 70]));
    expect((await app.request(`/api/sessions/${ID}/audio/answer-2.wav`)).status).toBe(404);
    expect((await app.request(`/api/sessions/${ID}/audio/session.md`)).status).toBe(404);
  });

  it('counts saved audio and deletes all of it', async () => {
    const app = await setup();
    expect(SavedAudioSchema.parse(await (await app.request('/api/audio')).json())).toEqual({ recordings: 1, sessions: 1, bytes: 4, running: 0 });
    const res = await app.request('/api/audio', { method: 'DELETE' });
    expect(AudioDeletedSchema.parse(await res.json())).toEqual({ deleted: 1, sessions: 1, skipped: 0 });
    expect((await app.request(`/api/sessions/${ID}/audio/answer-1.wav`)).status).toBe(404);
    expect(SavedAudioSchema.parse(await (await app.request('/api/audio')).json()).recordings).toBe(0);
  });
});
