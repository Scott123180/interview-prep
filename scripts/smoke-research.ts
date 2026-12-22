#!/usr/bin/env -S node_modules/.bin/tsx
// Opt-in live check of company research (`npm run smoke:research "<Company>" ["<Role title>"]`).
// NOT part of test:all: it starts the real research job (the `claude` CLI with WebSearch and
// WebFetch) and spends one research run, which takes minutes. It writes nothing to your library.
import { homedir } from 'node:os';
import { ResearchAnswerSchema, SECTION_LABELS } from '@interview-prep/shared';
import { createAiRuntime, personalAiFile } from '../apps/server/src/ai/index.ts';
import { resolveConfigPath } from '../apps/server/src/config/appConfig.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../apps/server/src/content/index.ts';
import { checkAnswer } from '../apps/server/src/research/answer.ts';
import { dayOf } from '../apps/server/src/research/briefFile.ts';
import { RESEARCH_PROMPT_ID, researchRequest } from '../apps/server/src/research/request.ts';
import { RESEARCH_TIMEOUT_MS } from '../apps/server/src/research/index.ts';
import { newRole } from '../apps/server/src/roles/levels.ts';
import { trackOf } from '../apps/server/src/roles/summary.ts';

const [company, title = 'Engineering Manager'] = process.argv.slice(2);
if (!company) {
  console.error('Usage: npm run smoke:research -- "<Company>" ["<Role title>"]');
  process.exit(2);
}

const env = { ...process.env, AI_PROVIDER: undefined };
const ai = await createAiRuntime({ env, personalFile: personalAiFile(resolveConfigPath(env, homedir())) });
const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR });
const now = Date.now();
const today = dayOf(now);
const { role } = newRole('smoke', { company, title, track: 'em' }, new Date(now).toISOString());
const categories = content.snapshot().taxonomy.categories;
const job = ai.forJob('research');
const setting = await job.setting();
console.log(`Researching ${company} (${title}) with ${setting.provider} / ${setting.model} (${setting.effort})…`);

try {
  const [system, prompt] = await Promise.all([ai.prompts.render(RESEARCH_PROMPT_ID), researchRequest(ai.prompts, { role, track: trackOf(content.scale(), 'em'), categories, today })]);
  const answer = await job.complete({ promptId: RESEARCH_PROMPT_ID, system, prompt, schema: ResearchAnswerSchema, timeoutMs: RESEARCH_TIMEOUT_MS });
  const brief = checkAnswer(answer, { company, title, generatedAt: new Date(now).toISOString(), today, ai: setting, categories: categories.map((c) => c.id) });
  for (const section of brief.sections) console.log(`${SECTION_LABELS[section.id].padEnd(32)} ${section.findings.length} finding(s)`);
  const s = brief.suggestions;
  console.log(`Sources ${brief.sources.length} · dropped ${brief.dropped} · values ${s.values?.items.length ?? 0} · persona ${s.persona ? 'yes' : 'no'} · reported questions ${s.questions?.items.length ?? 0}`);
  console.log(`PASS in ${((Date.now() - now) / 1000).toFixed(0)} s`);
} catch (error) {
  console.error(`FAIL after ${((Date.now() - now) / 1000).toFixed(0)} s: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
