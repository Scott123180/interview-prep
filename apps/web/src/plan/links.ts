import { practiceParams } from '@interview-prep/shared';

/** Where an item's Practice link goes (research R9, D-183): its question or type, for its role when active. */
export function practiceLink(item: { layer: string; question: string | null; category: string | null; round: string | null }, roleActive = true): string | null {
  const params = practiceParams(item, roleActive);
  return params ? `/practice?${new URLSearchParams(params).toString()}` : null;
}
