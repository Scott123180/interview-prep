import { mkdir, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, RecordingViewSchema, type SessionView, SessionViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn } from '../content/testing.ts';
import { createSttRuntime, type FakeSttScript } from '../stt/index.ts';
import { useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

const SCRIPT: FakeScript = { conversation: { 'interviewer/system': ['Tell me about a disagreement.', '[[FOLLOW_UP]] Why?', '[[END]] Thanks, bye.'] } };
const SPOKEN = 'Um, the situation was -- a launch date, you know.';

async function setupApp(options: { stt?: FakeSttScript; keepAudio?: boolean; withStt?: boolean } = {}) {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir, {
    'questions/c1.md': questionMd({ id: 'c1', title: 'Disagreement' }),
    'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes.'),
  });
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: SCRIPT });
  const stt = await createSttRuntime({ env: { STT_PROVIDER: 'fake' }, homeDir: dir, personalFile: join(dir, 'stt.yaml'), fakeScript: options.stt ?? { transcripts: [{ text: SPOKEN }] } });
  if (options.keepAudio) await stt.save({ model: 'small', device: 'auto', startAtLaunch: false, keepAudio: true });
  const app = createApp({ env: {}, homeDir: dir, content, ai, ...(options.withStt === false ? {} : { stt }), practice: { now: () => Date.UTC(2026, 11, 21, 9, 30), random: () => 0 } });
  return { app, libraryDir };
}

type App = Awaited<ReturnType<typeof setupApp>>['app'];
const SETUP = { type: 'behavioral', level: 'senior_em', persona: 'bar-raiser', pushback: 'high', source: { kind: 'random' }, length: { kind: 'questions', count: 1 }, feedback: 'end', answerBy: 'push-to-talk', interviewerVoice: true };
const postJson = (app: App, path: string, body: unknown) => app.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const record = (app: App, id: string, bytes = new Uint8Array([26, 69, 223, 163])) =>
  app.request(`/api/sessions/${id}/recordings`, { method: 'POST', headers: { 'content-type': 'audio/webm;codecs=opus' }, body: bytes });
const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;

/** A session waiting for its first answer. */
async function waiting(app: App): Promise<SessionView> {
  const view = SessionViewSchema.parse(await (await postJson(app, '/api/sessions', SETUP)).json());
  await (await postJson(app, `/api/sessions/${view.id}/turns`, {})).text();
  return view;
}

async function sendTurn(app: App, id: string, body: object) {
  const res = await postJson(app, `/api/sessions/${id}/turns`, body);
  const text = await res.text();
  return { status: res.status, text };
}

describe('voice recordings in a session', () => {
  it('transcribes a recording and returns its transcript and delivery', async () => {
    const { app } = await setupApp();
    const { id } = await waiting(app);
    const res = await record(app, id);
    expect(res.status).toBe(200);
    const recording = RecordingViewSchema.parse(await res.json());
    expect(recording.transcript.text).toBe('Um, the situation was a launch date, you know.');
    expect(recording.delivery).toMatchObject({ words: 9, fillers: { total: 2, counts: { um: 1, 'you know': 1 } }, pauses: { count: 1 } });
  });

  it('refuses a recording before the interviewer has asked', async () => {
    const { app } = await setupApp();
    const view = SessionViewSchema.parse(await (await postJson(app, '/api/sessions', SETUP)).json());
    const res = await record(app, view.id);
    expect(res.status).toBe(400);
  });

  it('refuses a recording for a paused or ended session, and an unknown one', async () => {
    const { app } = await setupApp();
    const { id } = await waiting(app);
    await postJson(app, `/api/sessions/${id}/pause`, {});
    expect((await errorOf(await record(app, id))).code).toBe('session_paused');
    await postJson(app, `/api/sessions/${id}/end`, {});
    expect((await errorOf(await record(app, id))).code).toBe('session_ended');
    expect((await record(app, 'no-such-session')).status).toBe(404);
  });

  it('answers 503 when speech to text fails, and holds nothing', async () => {
    const { app } = await setupApp({ stt: { transcripts: [{ fail: 'crashed' }] } });
    const { id } = await waiting(app);
    const res = await record(app, id);
    expect(res.status).toBe(503);
    expect((await errorOf(res)).code).toBe('stt_failed');
  });

  it('answers 503 when the app has no speech to text', async () => {
    const { app } = await setupApp({ withStt: false });
    const { id } = await waiting(app);
    expect((await record(app, id)).status).toBe(503);
  });

  it('sends the edited text with the recording and saves its delivery entry', async () => {
    const { app } = await setupApp();
    const { id } = await waiting(app);
    const recording = RecordingViewSchema.parse(await (await record(app, id)).json());
    const sent = await sendTurn(app, id, { answer: 'The situation was a launch date, you know.', recording: recording.id });
    expect(sent.status).toBe(200);
    const view = SessionViewSchema.parse(await (await app.request(`/api/sessions/${id}`)).json());
    expect(view.setup.answerBy).toBe('push-to-talk');
    expect(view.delivery).toEqual([expect.objectContaining({ answer: 1, words: 8, fillers: { total: 1, counts: { 'you know': 1 } }, pauses: expect.objectContaining({ count: 1 }) })]);
    const file = await readFile(view.file, 'utf8');
    expect(file).toContain('answer_by: push-to-talk');
    expect(file).toContain('interviewer_voice: true');
    expect(view.setup.interviewerVoice).toBe(true);
    expect(file).toMatch(/delivery:\n {2}- answer: 1/);
    expect(file).toContain('**You:** The situation was a launch date, you know.');
  });

  it('refuses a recording id that is not the held recording', async () => {
    const { app } = await setupApp();
    const { id } = await waiting(app);
    const first = RecordingViewSchema.parse(await (await record(app, id)).json());
    await record(app, id); // a re-recording replaces the first one
    const sent = await sendTurn(app, id, { answer: 'Hello', recording: first.id });
    expect(sent.status).toBe(400);
    expect(sent.text).toContain('Record your answer again');
  });

  it('gives typed answers no delivery entry and writes no delivery key', async () => {
    const { app } = await setupApp();
    const { id } = await waiting(app);
    await sendTurn(app, id, { answer: 'Typed answer.' });
    const view = SessionViewSchema.parse(await (await app.request(`/api/sessions/${id}`)).json());
    expect(view.delivery).toEqual([]);
    expect(await readFile(view.file, 'utf8')).not.toContain('delivery:');
  });

  it('reads delivery and the answer mode back from the file after a restart', async () => {
    const { app, libraryDir } = await setupApp();
    const { id } = await waiting(app);
    const recording = RecordingViewSchema.parse(await (await record(app, id)).json());
    await sendTurn(app, id, { answer: 'Short answer.', recording: recording.id });
    const fresh = await setupAppOn(libraryDir);
    const view = SessionViewSchema.parse(await (await fresh.request(`/api/sessions/${id}`)).json());
    expect(view.setup.answerBy).toBe('push-to-talk');
    expect(view.delivery).toHaveLength(1);
  });
});

describe('keeping audio', () => {
  it('writes nothing to disk when keep audio is off', async () => {
    const { app, libraryDir } = await setupApp();
    const { id } = await waiting(app);
    const recording = RecordingViewSchema.parse(await (await record(app, id)).json());
    await sendTurn(app, id, { answer: 'Hello.', recording: recording.id });
    expect(await readdir(join(libraryDir, 'sessions', id))).not.toContain('audio');
  });

  it('saves the sent recording under audio/ and names it in the entry when keep audio is on', async () => {
    const { app, libraryDir } = await setupApp({ keepAudio: true });
    const { id } = await waiting(app);
    await record(app, id, new Uint8Array([9, 9, 9])); // replaced: never written
    const recording = RecordingViewSchema.parse(await (await record(app, id, new Uint8Array([1, 2, 3, 4]))).json());
    await sendTurn(app, id, { answer: 'Hello.', recording: recording.id });
    expect(await readdir(join(libraryDir, 'sessions', id, 'audio'))).toEqual(['answer-1.webm']);
    expect([...(await readFile(join(libraryDir, 'sessions', id, 'audio', 'answer-1.webm')))]).toEqual([1, 2, 3, 4]);
    const view = SessionViewSchema.parse(await (await app.request(`/api/sessions/${id}`)).json());
    expect(view.delivery![0]!.audio).toBe('audio/answer-1.webm');
  });
});

/** A second app on the same library (as after a restart); the session reads back from its file. */
async function setupAppOn(libraryDir: string) {
  const dir = join(libraryDir, '..');
  const content = await createContentLibrary({ builtInDir: join(dir, 'content'), libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: SCRIPT });
  return createApp({ env: {}, homeDir: dir, content, ai });
}
