#!/usr/bin/env -S node_modules/.bin/tsx
// Checks the built-in coding bank in real containers (`npm run coding:verify`, 034 US5, D-534):
// for every problem with tests, the Python reference solution passes every example and hidden
// test, and the generated starter in each language runs every example to a result. Too slow for
// test:all (problems × 7 languages), so it runs on demand after the bank changes.
//
//   npm run coding:verify -- [--only id,id] [--languages python,go] [--concurrency 6]
import { readFile } from 'node:fs/promises';
import type { Language } from '@interview-prep/shared';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../apps/server/src/content/index.ts';
import { createCodingService, loadCodingConfig, loadCodingImages, readCodingProblem } from '../apps/server/src/coding/index.ts';
import { referenceFile } from '../apps/server/src/coding/referenceFiles.ts';
import { exitCode, parseVerifyArgs, type ProblemVerdict, runPool, summaryLine, verdictLine } from './lib/coding-verify-lib.ts';

let options;
try {
  options = parseVerifyArgs(process.argv.slice(2));
} catch (error) {
  console.error((error as Error).message);
  process.exit(2);
}

const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR });
const coding = content.snapshot().questions.filter((q) => q.coding !== undefined && (options.only.length === 0 || options.only.includes(q.id)));
const unknown = options.only.filter((id) => !coding.some((q) => q.id === id));
if (unknown.length > 0) {
  console.error(`No built-in problem with tests has the id: ${unknown.join(', ')}.`);
  process.exit(2);
}

const config = { ...(await loadCodingConfig()), timeout_seconds: 10, memory_mb: 256, output_kb: 256 };
const service = createCodingService({ config, images: await loadCodingImages() });
const view = await service.view();
if (!view.runtime.ready) {
  console.error(view.runtime.message);
  process.exit(1);
}
const missing = view.images.filter((i) => i.state !== 'ready');
if (missing.length > 0) console.warn(`Not set up: ${missing.map((i) => i.label).join(', ')}. Run \`npm run coding:images\`; those runs will fail.`);

const failures = (tests: { name: string; passed: boolean; error: string | null; actual: string | null; expected: string }[]) =>
  tests.filter((t) => !t.passed).map((t) => `${t.name}: ${t.error ?? `expected ${t.expected}, got ${t.actual}`}`);

type Job = { id: string; file: string; kind: 'reference' } | { id: string; file: string; kind: 'starter'; language: Language };
const jobs: Job[] = coding.flatMap((q) => [
  ...(options.languages.includes('python') ? [{ id: q.id, file: q.file, kind: 'reference' as const }] : []),
  ...options.languages.map((language) => ({ id: q.id, file: q.file, kind: 'starter' as const, language })),
]);

const verdicts = new Map<string, ProblemVerdict>(coding.map((q) => [q.id, { id: q.id, reference: null, starters: {} }]));
const remaining = new Map(coding.map((q) => [q.id, jobs.filter((j) => j.id === q.id).length]));
const started = performance.now();

await runPool(jobs, options.concurrency, async (job) => {
  const problem = (await readCodingProblem(job.file))!;
  const verdict = verdicts.get(job.id)!;
  const base = { fn: problem.function, signature: problem.signature, compare: problem.compare, examples: problem.examples };
  if (job.kind === 'reference') {
    const code = await readFile(referenceFile(job.id), 'utf8').catch(() => null);
    if (code === null) {
      verdict.reference = { passed: 0, total: 0, problem: 'no reference file' };
    } else {
      // Hidden tests run as visible ones here, so a failure names the test and both values.
      const r = await service.runner.run({ ...base, examples: [...problem.examples, ...problem.hidden], language: 'python', code, hidden: [] });
      const bad = failures(r.tests);
      const total = r.tests.length;
      verdict.reference = { passed: total - bad.length, total, problem: r.status !== 'completed' ? (r.message ?? r.status) : bad.length > 0 ? bad.join('; ') : null };
    }
  } else {
    const r = await service.runner.run({ ...base, language: job.language, code: problem.languages[job.language]!.starter, hidden: [] });
    const broken = r.tests.filter((t) => t.error !== null || t.actual === null);
    verdict.starters[job.language] = r.status !== 'completed' ? (r.message ?? r.status) : broken.length > 0 ? `${broken[0]!.name}: ${broken[0]!.error ?? 'no result'}` : null;
  }
  const left = remaining.get(job.id)! - 1;
  remaining.set(job.id, left);
  if (left === 0) console.log(verdictLine(verdict));
});

const all = [...verdicts.values()];
console.log(summaryLine(all, performance.now() - started));
process.exit(exitCode(all));
