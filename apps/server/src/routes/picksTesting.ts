import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createAiRuntime } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';

/** Test-only app with the fake planner and coach, on 2026-12-22 (picks and Today route tests). */
const NOW = Date.parse('2026-12-22T10:00:00.000Z');
const ITEM = { layer: 'foundation', also: [], kind: 'drill', minutes: 30, category: 'behavioral', question: null, collection: null, round: null, condition: null, reason: 'Why.' };
const PLANNER = { note: 'Start.', foundation: 'Core.', overlays: [], weeks: [{ week: 1, theme: 'One', items: [{ ...ITEM, title: 'Tuesday drill', day: 'tue' }, { ...ITEM, title: 'Saturday drill', day: 'sat', category: 'people-management' }] }], readiness: [] };
const COACH = { picks: [{ number: 1, reasons: ['Do the Tuesday drill tonight.'] }, { number: 2, reasons: ['Then Saturday.'] }, { number: 3, reasons: ['A story for your first coverage gap.'] }] };
export const INPUT = { tracks: ['em'], targetLevels: { em: 'senior_em' }, weeks: 2, weeklyHours: 3, days: ['tue', 'sat'], roles: [], selfRatings: {} };

/** A setup function per test file: `await setup()` gives `send(method, path, body?)` on a fresh app and library. */
export function picksApp() {
  const tempDir = useTempDir();
  return async function setup(library = true) {
    const dir = await tempDir();
    const libraryDir = library ? join(dir, 'library') : undefined;
    if (libraryDir) await mkdir(libraryDir, { recursive: true });
    const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
    const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: { complete: { 'planner/system': PLANNER, 'coach/picks-system': COACH } } });
    const app = createApp({ env: {}, homeDir: dir, content, ai, roles: { now: () => NOW } });
    const send = (method: string, path: string, body?: unknown) =>
      app.request(`http://localhost/api${path}`, body === undefined ? { method } : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return { send, libraryDir };
  };
}
