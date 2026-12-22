import { type AiUsedInfo, PROVIDER_LABELS, type PickView } from '@interview-prep/shared';

/** Where Start goes: Practice prefilled for the pick. */
/** Where a pick's Start goes: its own path (a story, 019), else Practice prefilled. */
export const practicePath = (pick: Pick<PickView, 'practice'> & { start?: string | undefined }) => pick.start ?? `/practice?${new URLSearchParams(pick.practice).toString()}`;

/** "Claude · claude-opus-5-5 · medium". */
export const aiText = (ai: AiUsedInfo) => `${ai.provider === 'fake' ? 'Fake provider' : PROVIDER_LABELS[ai.provider]} · ${ai.model} · ${ai.effort}`;

/** "for Kestrel Health" or "Foundation". */
export const forText = (pick: Pick<PickView, 'forRole'>) => (pick.forRole ? `for ${pick.forRole.name}` : 'Foundation');

/** "also counts toward Foundation and Northwind". */
export function countsText(counts: readonly string[]): string | null {
  if (counts.length === 0) return null;
  const last = counts[counts.length - 1]!;
  return `also counts toward ${counts.length === 1 ? last : `${counts.slice(0, -1).join(', ')} and ${last}`}`;
}

export const PENDING_TEXT = 'Your coach is writing today’s reasons…';
export const FAILED_TEXT = 'The coach couldn’t word today’s reasons, so these are the plain ones.';
