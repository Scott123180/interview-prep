import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { readIntakeText, readPlanLog, readPlanText } from './files.ts';
import { matchesPatch } from './patches.ts';

// The screenshot fixture plan (e2e/fixtures/plan-library/) must stay valid and name real content.
const FOLDER = fileURLToPath(new URL('../../../../e2e/fixtures/plan-library/plans/main/', import.meta.url));
const ROLES = fileURLToPath(new URL('../../../../e2e/fixtures/library/roles/', import.meta.url));

describe('screenshot fixture plan', () => {
  it('loads the intake, the plan and its change log without issues', async () => {
    const intake = readIntakeText(await readFile(join(FOLDER, 'intake.yaml'), 'utf8'), 'intake.yaml');
    const plan = readPlanText(await readFile(join(FOLDER, 'plan.yaml'), 'utf8'), 'plan.yaml');
    const log = readPlanLog(await readFile(join(FOLDER, 'changes.jsonl'), 'utf8'), 'changes.jsonl');
    if (!intake.ok) throw new Error(JSON.stringify(intake.issue));
    if (!plan.ok) throw new Error(JSON.stringify(plan.issue));
    expect(log.issues).toEqual([]);
    expect(matchesPatch(plan.plan, log.lines.at(-1)!.after)).toBe(true);
  });

  it('names fixture roles, known questions and categories, and round dates the roles hold', async () => {
    const snapshot = (await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR })).snapshot();
    const read = readPlanText(await readFile(join(FOLDER, 'plan.yaml'), 'utf8'), 'plan.yaml');
    if (!read.ok) throw new Error(JSON.stringify(read.issue));
    for (const layer of read.plan.layers.slice(1)) {
      const role = await readFile(join(ROLES, layer.id, 'role.yaml'), 'utf8');
      for (const anchor of layer.rounds) expect(role).toContain(`date: ${anchor.date}`);
    }
    for (const item of read.plan.weeks.flatMap((w) => w.items)) {
      if (item.question) expect(snapshot.questionsById.get(item.question)?.category).toBe(item.category);
      if (item.category) expect(snapshot.taxonomy.categories.map((c) => c.id)).toContain(item.category);
    }
  });
});
