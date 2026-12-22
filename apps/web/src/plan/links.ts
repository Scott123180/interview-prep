import { type PlanKind, practiceParams } from '@interview-prep/shared';

type StoryItem = { kind: PlanKind; story?: string | undefined };

/** Where a story item goes (D-310): its story's rehearsal, else the story bank; null for other kinds. */
export function storyLink(item: StoryItem): string | null {
  if (item.kind !== 'story') return null;
  return item.story ? `/story-bank/${encodeURIComponent(item.story)}` : '/story-bank';
}

/** The words on an item's link. */
export const linkLabel = (item: StoryItem): string => (item.kind !== 'story' ? 'Practice' : item.story ? 'Rehearse' : 'Story bank');

/** Where an item's Practice link goes (research R9, D-183): its question or type, for its role when active. */
export function practiceLink(item: { layer: string; question: string | null; category: string | null; round: string | null }, roleActive = true): string | null {
  const params = practiceParams(item, roleActive);
  return params ? `/practice?${new URLSearchParams(params).toString()}` : null;
}
