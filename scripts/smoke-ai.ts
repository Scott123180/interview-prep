#!/usr/bin/env -S node_modules/.bin/tsx
// Opt-in live check of the AI providers (`npm run smoke:ai`). NOT part of test:all: it starts the
// real `claude` and `agy` CLIs and spends one tiny model call per job (spec FR-025).
import { homedir } from 'node:os';
import { createAiRuntime, personalAiFile } from '../apps/server/src/ai/index.ts';
import { resolveConfigPath } from '../apps/server/src/config/appConfig.ts';

const env = { ...process.env, AI_PROVIDER: undefined };
const ai = await createAiRuntime({ env, personalFile: personalAiFile(resolveConfigPath(env, homedir())) });
const view = await ai.view();

for (const provider of view.providers) console.log(`${provider.provider.padEnd(12)} ${provider.message}`);
for (const error of view.configErrors) console.log(`config: ${error.file} ${error.field}: ${error.message}`);

let failed = 0;
for (const row of view.jobs) {
  const result = await ai.test(row.job);
  if (!result.ok) failed += 1;
  const { provider, model, effort } = row.setting;
  console.log(`${result.ok ? 'PASS' : 'FAIL'}  ${row.label.padEnd(22)} ${provider}/${model}/${effort}  ${(result.durationMs / 1000).toFixed(1)} s  ${result.ok ? '' : result.message}`);
}
process.exit(failed === 0 ? 0 : 1);
