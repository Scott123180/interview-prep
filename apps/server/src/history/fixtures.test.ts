import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { createSessionIndex, isValid } from './sessionIndex.ts';

// The fixture library seeds the E2E and screenshot runs (contracts/files.md); it must stay valid.
const FIXTURE_LIBRARY = fileURLToPath(new URL('../../../../e2e/fixtures/library/', import.meta.url));

describe('e2e fixture library', () => {
  it('holds six valid sessions (a system design round since 020, a coding round since 021) whose questions and personas exist in the built-in content', async () => {
    const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR });
    const sessions = await createSessionIndex({ libraryDir: () => FIXTURE_LIBRARY }).load();
    expect(sessions).toHaveLength(6);
    const snapshot = content.snapshot();
    for (const session of sessions) {
      if (!isValid(session)) throw new Error(`${session.id}: ${JSON.stringify(session.read)}`);
      const fm = session.read.record.frontMatter;
      expect(fm.questions.every((id) => snapshot.questionsById.has(id))).toBe(true);
      expect(snapshot.personas.some((p) => p.id === fm.persona)).toBe(true);
    }
  });

  it('has four readable reports and never asks the questions other journeys rely on', async () => {
    const sessions = await createSessionIndex({ libraryDir: () => FIXTURE_LIBRARY }).load();
    expect(sessions.filter((s) => s.report?.ok)).toHaveLength(4);
    expect(sessions.some((s) => s.report && !s.report.ok)).toBe(false);
    const asked = sessions.flatMap((s) => (isValid(s) ? s.read.record.frontMatter.questions : []));
    expect(asked.filter((id) => id === 'people-underperformer' || /conflict|disagree|failed/.test(id))).toEqual([]);
  });

  it('keeps the audio file of every kept recording it names (017)', async () => {
    const sessions = (await createSessionIndex({ libraryDir: () => FIXTURE_LIBRARY }).load()).filter(isValid);
    const audio = sessions.flatMap((s) => s.read.record.frontMatter.delivery.flatMap((d) => (d.audio ? [join(FIXTURE_LIBRARY, 'sessions', s.id, d.audio)] : [])));
    expect(audio).toHaveLength(1);
    expect(audio.every((file) => existsSync(file))).toBe(true);
  });
});
