#!/usr/bin/env node
// Full check (constitution II): typecheck, lint, unit + integration, headless E2E.
// Prints per-step and total wall-clock time. Fails on any failure, any skipped test, or >= 300 s.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { budgetVerdict, countPlaywrightSkipped, countVitestSkipped, formatDuration } from './lib/test-all-lib.ts';

const BIN = 'node_modules/.bin';
const VITEST_REPORT = 'reports/vitest.json';
const PLAYWRIGHT_REPORT = 'reports/playwright.json';

/** Run a step with buffered output; print a one-line result, plus the output when it fails. */
function step(name, command, args, env = {}) {
  const started = performance.now();
  return new Promise((resolve) => {
    const child = spawn(command, args, { env: { ...process.env, FORCE_COLOR: '1', ...env } });
    let output = '';
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    child.on('close', (code) => {
      const ms = performance.now() - started;
      console.log(`${code === 0 ? 'PASS' : 'FAIL'}  ${name.padEnd(10)} ${formatDuration(ms)}`);
      if (code !== 0) console.log(output);
      resolve({ name, ok: code === 0, output });
    });
  });
}

function skippedProblems() {
  const vitest = countVitestSkipped(JSON.parse(readFileSync(VITEST_REPORT, 'utf8')));
  const playwright = countPlaywrightSkipped(JSON.parse(readFileSync(PLAYWRIGHT_REPORT, 'utf8')));
  return [vitest && `${vitest} skipped Vitest test(s)`, playwright && `${playwright} skipped Playwright test(s)`].filter(Boolean);
}

mkdirSync('reports', { recursive: true });
const started = performance.now();
const results = await Promise.all([
  step('typecheck', 'npm', ['run', '--silent', 'typecheck']),
  step('lint', `${BIN}/eslint`, ['--max-warnings', '0', '.']),
  step('vitest', `${BIN}/vitest`, ['run', '--reporter=default', '--reporter=json', `--outputFile.json=${VITEST_REPORT}`]),
  step('e2e', `${BIN}/playwright`, ['test', '--reporter=list,json'], { PLAYWRIGHT_JSON_OUTPUT_NAME: PLAYWRIGHT_REPORT }),
]);
const failures = results.filter((r) => !r.ok).map((r) => `${r.name} failed`);
const skipped = failures.length ? [] : skippedProblems();
const verdict = budgetVerdict(performance.now() - started);

console.log(`\n${verdict.message}`);
for (const problem of [...failures, ...skipped]) console.log(`- ${problem}`);
const ok = failures.length === 0 && skipped.length === 0 && verdict.ok;
console.log(ok ? 'test:all passed.' : 'test:all FAILED.');
process.exit(ok ? 0 : 1);
