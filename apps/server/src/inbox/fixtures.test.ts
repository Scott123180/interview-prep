import { cp, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findQuote } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { CHANGES_FILE, readChangeLog } from './changeLog.ts';
import { createItemStore } from './scan.ts';

// The fixture inbox seeds the E2E and screenshot runs (contracts/files.md Fixtures); it must stay valid.
const FIXTURE_INBOX = fileURLToPath(new URL('../../../../e2e/fixtures/library/inbox/', import.meta.url));
const tempDir = useTempDir();

describe('e2e fixture inbox', () => {
  it('holds three valid items whose quotes are in their text, and a valid change log', async () => {
    const dir = join(await tempDir(), 'inbox');
    await cp(FIXTURE_INBOX, dir, { recursive: true });
    const { items, issues } = await createItemStore({ now: Date.now }).scan(dir);
    expect(issues).toEqual([]);
    expect(items.map((i) => [i.id, i.status]).sort()).toEqual([
      ['2026-12-12-hm-call-notes', 'processed'],
      ['2026-12-18-northwind-onsite-booked', 'new'],
      ['2026-12-19-kestrel-staff-swe', 'new'],
    ]);
    for (const item of items) for (const s of item.suggestions) expect(findQuote(item.text, s.quote), `${item.id} ${s.id}`).not.toBeNull();
    expect(await readdir(dir)).not.toContain('done');
    const log = readChangeLog(await readFile(join(dir, CHANGES_FILE), 'utf8'), CHANGES_FILE);
    expect(log.issues).toEqual([]);
    expect(log.applies.map((a) => a.item)).toEqual(['2026-12-12-hm-call-notes']);
  });
});
