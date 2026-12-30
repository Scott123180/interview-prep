import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { RoleSummary } from '@interview-prep/shared';
import { createAiRuntime } from '../ai/index.ts';
import { createContentLibrary } from '../content/index.ts';
import { writeBuiltIn } from '../content/testing.ts';
import { createOfferService } from './service.ts';

/** A board summary with every optional field empty; tests override what they need. */
export function summary(overrides: Partial<RoleSummary> & Pick<RoleSummary, 'slug' | 'company'>): RoleSummary {
  return { title: 'Engineering Manager', track: 'em', stage: 'interviewing', levelName: null, level: null, pending: false, next: null, lesson: null, archived: false, ...overrides };
}

export const NORTHWIND_ROLE = summary({ slug: 'northwind', company: 'Northwind', title: 'Senior EM, Autonomy', levelName: 'Senior EM', stage: 'offer', level: { id: 'senior_em', name: 'Senior EM', status: 'confirmed' } });
export const FERROUS_ROLE = summary({ slug: 'ferrous', company: 'Ferrous', title: 'EM, Payments', levelName: 'EM II', stage: 'offer', level: { id: 'senior_em', name: 'Senior EM', status: 'confirmed' } });

/** An offer service over a temp library with the test scale, the given roles and a fixed clock (2027-01-18 noon). */
export async function offerSetup(dir: string, roles: RoleSummary[] = [NORTHWIND_ROLE, FERROUS_ROLE], options: { library?: boolean } = {}) {
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir);
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, ...(options.library === false ? {} : { libraryDir }) });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml') });
  const list = { roles, issues: [], library: options.library !== false };
  let time = new Date(2027, 0, 18, 12).getTime();
  const offers = createOfferService({ content, roles: { list: async () => list }, ai, now: () => time });
  return { offers, libraryDir, folder: join(libraryDir, 'offers'), tick: (ms = 1000) => (time += ms) };
}
