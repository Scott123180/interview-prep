#!/usr/bin/env node
// Headless screenshots of every nav screen into docs/milestones/<milestone>/ (constitution III).
// Usage: npm run screenshots -- M1   (or MILESTONE=M1 npm run screenshots)
import { spawnSync } from 'node:child_process';
import { parseMilestone } from './lib/screenshots-lib.ts';

let milestone;
try {
  milestone = parseMilestone(process.argv.slice(2), process.env);
} catch (error) {
  console.error(error.message);
  process.exit(2);
}

const result = spawnSync('node_modules/.bin/playwright', ['test', '-c', 'playwright.screenshots.config.ts'], {
  stdio: 'inherit',
  env: { ...process.env, MILESTONE: milestone },
});
if (result.status === 0) console.log(`Screenshots written to docs/milestones/${milestone}/`);
process.exit(result.status ?? 1);
