#!/usr/bin/env -S node_modules/.bin/tsx
// Opt-in live check of local speech to text (`npm run smoke:stt`). NOT part of test:all: it starts
// the real sidecar (sidecars/stt), loads the configured faster-whisper model and transcribes a
// short bundled recording. Audio stays on this computer.
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { resolveConfigPath } from '../apps/server/src/config/appConfig.ts';
import { createSttRuntime, isSttFailure, personalSttFile } from '../apps/server/src/stt/index.ts';

const WAV = fileURLToPath(new URL('../sidecars/stt/fixtures/hello.wav', import.meta.url));
const env = { ...process.env, STT_PROVIDER: undefined };
const stt = await createSttRuntime({ env, homeDir: homedir(), personalFile: personalSttFile(resolveConfigPath(env, homedir())) });

const before = await stt.view();
console.log(`settings  ${before.settings.model} on ${before.settings.device}`);
console.log(`status    ${before.status.state}: ${before.status.message}${before.status.command ? `\n          ${before.status.command}` : ''}`);
let ok = false;
try {
  const started = performance.now();
  const transcript = await stt.transcribe(new Uint8Array(await readFile(WAV)));
  console.log(`heard     "${transcript.text}"`);
  console.log(`device    ${transcript.device} · ${transcript.words.length} timed words · audio ${transcript.durationSec} s`);
  console.log(`time      ${(transcript.elapsedMs / 1000).toFixed(1)} s transcribing, ${((performance.now() - started) / 1000).toFixed(1)} s with start-up`);
  ok = transcript.text.trim().length > 0;
} catch (error) {
  if (!isSttFailure(error)) throw error;
  console.log(`FAIL      ${error.kind}: ${error.message}${error.detail ? `\n          ${error.detail}` : ''}`);
}
console.log(`status    ${(await stt.view()).status.message}`);
await stt.close();
console.log(ok ? 'PASS' : 'FAIL');
process.exit(ok ? 0 : 1);
