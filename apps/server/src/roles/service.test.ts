import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { TimelineEvent } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { BankError } from '../questionBank/index.ts';
import { fakeAi, useTempDir } from '../test-helpers.ts';
import { createRoleService } from './index.ts';

const tempDir = useTempDir();
const NOW = Date.parse('2026-12-21T10:00:00.000Z');
const INPUT = { company: 'Larkspur Systems', title: 'Engineering Manager', track: 'em' as const };

async function setup() {
  const libraryDir = join(await tempDir(), 'library');
  await mkdir(libraryDir, { recursive: true });
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const roles = createRoleService({ content, ai: await fakeAi(), now: () => NOW });
  const timeline = async (slug: string): Promise<TimelineEvent[]> =>
    (await readFile(join(libraryDir, 'roles', slug, 'timeline.jsonl'), 'utf8')).trim().split('\n').map((l) => JSON.parse(l) as TimelineEvent);
  return { roles, libraryDir, timeline };
}

describe('role service: applyChange and create with an inbox label', () => {
  it('stores the inbox label on the created event', async () => {
    const { roles, timeline } = await setup();
    const detail = await roles.create(INPUT, { via: 'Kestrel posting' });
    expect(await timeline(detail.role.slug)).toEqual([{ at: '2026-12-21T10:00:00.000Z', kind: 'created', stage: 'researching', via: 'Kestrel posting' }]);
  });

  it("applies a rule to the role as it is on disk and appends the rule's events", async () => {
    const { roles, libraryDir, timeline } = await setup();
    const { role } = await roles.create(INPUT);
    const file = join(libraryDir, 'roles', role.slug, 'role.yaml');
    await writeFile(file, (await readFile(file, 'utf8')).replace('stage: researching', 'stage: applied'));
    const detail = await roles.applyChange(role.slug, (current, at) => ({
      role: { ...current, stage: 'screening' },
      events: [{ at, kind: 'stage', from: current.stage, to: 'screening', via: 'Re: Phone screen' }],
    }));
    expect(detail.role.stage).toBe('screening');
    expect((await timeline(role.slug)).at(-1)).toEqual({ at: '2026-12-21T10:00:00.000Z', kind: 'stage', from: 'applied', to: 'screening', via: 'Re: Phone screen' });
  });

  it('writes nothing when the rule returns null, and passes on its refusal', async () => {
    const { roles, timeline } = await setup();
    const { role } = await roles.create(INPUT);
    await roles.applyChange(role.slug, () => null);
    expect(await timeline(role.slug)).toHaveLength(1);
    await expect(roles.applyChange(role.slug, () => { throw new BankError('changed_since', 'Changed.', 409); })).rejects.toMatchObject({ code: 'changed_since' });
  });
});
