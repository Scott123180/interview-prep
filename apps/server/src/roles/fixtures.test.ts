import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { createRoleIndex } from './roleIndex.ts';
import { readTimelineText } from './timelineFile.ts';

// The fixture roles seed the E2E and screenshot runs (contracts/files.md); they must stay valid.
const FIXTURE_LIBRARY = fileURLToPath(new URL('../../../../e2e/fixtures/library/', import.meta.url));

describe('e2e fixture roles', () => {
  it('holds five valid roles whose levels (when set) and timeline levels are on the built-in scale of their track', async () => {
    const scale = (await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR })).scale();
    const roles = await createRoleIndex({ libraryDir: () => FIXTURE_LIBRARY }).load();
    expect(roles).toHaveLength(5);
    for (const indexed of roles) {
      if (!indexed.read.ok) throw new Error(JSON.stringify(indexed.read.issue));
      const role = indexed.read.role;
      const ids = scale.tracks[role.track].levels.map((l) => l.id);
      if (role.level) expect(ids).toContain(role.level.id);
      const timeline = readTimelineText(await readFile(join(indexed.folder, 'timeline.jsonl'), 'utf8'), 'timeline.jsonl');
      expect(timeline.issues).toEqual([]);
      for (const event of timeline.events) if ('level' in event) expect(ids).toContain(event.level);
    }
  });
});
