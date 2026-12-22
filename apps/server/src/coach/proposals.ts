import type { ProposalEntry, ProposalView } from '@interview-prep/shared';
import type { PlanService } from '../plan/index.ts';
import { type RawBlock, readBlock, UNREADABLE_BLOCK } from './block.ts';

/** Proposal entries from the coach's block, and their views against today's plan (research R4, D-228). */

const nextId = (entries: readonly ProposalEntry[]) => `c${Math.max(0, ...entries.map((p) => Number(p.id.slice(1)) || 0)) + 1}`;

/** The entry for a block at the end of coach message `message`: pending, or invalid when unreadable. */
export function proposalEntry(block: RawBlock, message: number, existing: readonly ProposalEntry[]): ProposalEntry {
  const read = readBlock(block);
  const id = nextId(existing);
  if (!read.ok) return { id, message, summary: 'Proposed plan change', changes: [], state: 'invalid', problem: UNREADABLE_BLOCK };
  return { id, message, summary: read.block.summary, changes: read.block.changes, state: 'pending' };
}

const base = (p: ProposalEntry) => ({ id: p.id, message: p.message, summary: p.summary, problem: null, warnings: [], preview: null, change: p.change ?? null });

/** Views of a conversation's proposals: pending ones previewed against the current plan, applied ones checked for Undo. */
export async function proposalViews(entries: readonly ProposalEntry[], plans: Pick<PlanService, 'proposalPreview' | 'undoneChanges'>): Promise<ProposalView[]> {
  // The whole log, not the view's newest changes, so an older undone change still reads as undone.
  const undone: ReadonlySet<string> = entries.some((p) => p.state === 'applied') ? await plans.undoneChanges() : new Set();
  return Promise.all(entries.map(async (p): Promise<ProposalView> => {
    if (p.state === 'invalid') return { ...base(p), state: 'invalid', problem: p.problem ?? UNREADABLE_BLOCK };
    if (p.state === 'dismissed') return { ...base(p), state: 'dismissed' };
    if (p.state === 'applied') return { ...base(p), state: p.change !== undefined && undone.has(p.change) ? 'undone' : 'applied' };
    const check = await plans.proposalPreview({ summary: p.summary, changes: p.changes });
    if (check.state === 'no-plan') return { ...base(p), state: 'no-plan', problem: 'There is no plan to change yet.' };
    if (check.state === 'invalid') return { ...base(p), state: 'invalid', problem: check.problem, warnings: check.warnings };
    return { ...base(p), state: 'pending', preview: check.preview, warnings: check.warnings };
  }));
}
