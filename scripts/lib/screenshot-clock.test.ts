import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Every gate screenshot runs on the fixed clock (031, FR-010): its `test` must come from
// e2e/support/clock.ts, which installs the page clock, never straight from Playwright.

const DIR = 'e2e/screenshots';
const files = readdirSync(DIR).filter((f) => f.endsWith('.screenshot.ts'));

describe('gate screenshot files', () => {
  it('exist', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)('%s takes test from the fixed-clock support module', (file) => {
    const text = readFileSync(join(DIR, file), 'utf8');

    expect(text).toMatch(/import \{[^}]*\btest\b[^}]*\} from '\.\.\/support\/clock\.ts';/);
    expect(text).not.toMatch(/import \{[^}]*\btest\b[^}]*\} from '@playwright\/test';/);
  });
});
