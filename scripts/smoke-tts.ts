#!/usr/bin/env -S node_modules/.bin/tsx
// Opt-in live check of local voices (`npm run smoke:tts`). NOT part of test:all: it starts the real
// Piper sidecar (sidecars/tts) and speaks one sentence with the interviewer voice from Settings.
// It never downloads a voice; without an English voice it says so and fails. Nothing leaves this computer.
import { mkdtemp, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveConfigPath } from '../apps/server/src/config/appConfig.ts';
import { createTtsRuntime, isTtsFailure, personalTtsFile } from '../apps/server/src/tts/index.ts';

const SENTENCE = 'Tell me about a time you had to deliver difficult news to your team.';
const env = { ...process.env, TTS_PROVIDER: undefined };
// A fresh cache, so the sentence is really synthesized.
const cacheDir = await mkdtemp(join(tmpdir(), 'interview-prep-smoke-tts-'));
const tts = await createTtsRuntime({ env, homeDir: homedir(), personalFile: personalTtsFile(resolveConfigPath(env, homedir())), cacheDir });

const view = await tts.view();
console.log(`voices    ${view.voices.map((v) => v.id).join(', ') || 'none'} in ${view.settings.voicesDir}`);
console.log(`roles     interviewer ${view.status.roles.interviewer.voice ?? '-'}, coach ${view.status.roles.coach.voice ?? '-'}`);
console.log(`status    ${view.status.state}: ${view.status.message}${view.status.command ? `\n          ${view.status.command}` : ''}`);
let ok = false;
try {
  const started = performance.now();
  const audio = await tts.speak({ text: SENTENCE, role: 'interviewer' });
  const file = join(cacheDir, 'smoke.wav');
  await writeFile(file, audio);
  const header = new TextDecoder().decode(audio.slice(0, 4));
  console.log(`audio     ${audio.length} bytes (${header}) in ${((performance.now() - started) / 1000).toFixed(1)} s, saved to ${file}`);
  ok = header === 'RIFF' && audio.length > 1000;
} catch (error) {
  if (!isTtsFailure(error)) throw error;
  console.log(`FAIL      ${error.kind}: ${error.message}${error.detail ? `\n          ${error.detail}` : ''}`);
}
console.log(`status    ${(await tts.view()).status.message}`);
await tts.close();
console.log(ok ? 'PASS' : 'FAIL');
process.exit(ok ? 0 : 1);
