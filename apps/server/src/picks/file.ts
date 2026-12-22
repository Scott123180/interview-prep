import { createHash } from 'node:crypto';
import { type PicksFile, PicksFileSchema, type PlanBody } from '@interview-prep/shared';
import { parse, stringify } from 'yaml';
import type { SessionFact } from '../history/index.ts';

/** `plans/main/picks.yaml` (contracts/files.md): read leniently, written in full. */

const HEADER = '# The coach\'s pick (013): written by the app, safe to delete (the next open words the picks again).\n';

export function readPicks(text: string | undefined): PicksFile | null {
  if (text === undefined) return null;
  try {
    const parsed = PicksFileSchema.safeParse(parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function renderPicks(file: PicksFile): string {
  return HEADER + stringify(file, { lineWidth: 0 });
}

export interface BasisInput {
  today: string;
  plan: PlanBody;
  facts: readonly SessionFact[];
  /** The keys of the top 3 candidates, in order. */
  top: readonly string[];
}

/** What the saved wording depends on (research R3): a new day, plan build, finished or graded session, or top 3. */
export function basisOf(input: BasisInput): string {
  const sessions = input.facts
    .filter((f) => f.status !== 'active' && f.answered)
    .map((f) => `${f.id}:${f.status}:${f.score !== null}`)
    .sort();
  const text = JSON.stringify([input.today, input.plan.generatedAt, sessions, input.top]);
  return createHash('sha256').update(text).digest('hex').slice(0, 16);
}
