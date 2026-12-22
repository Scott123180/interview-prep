/** Where an item's Practice link goes (research R9, D-183): its question or type, for its role when active. */
export function practiceLink(item: { layer: string; question: string | null; category: string | null; round: string | null }, roleActive = true): string | null {
  if (!item.question && !item.category) return null;
  const params = new URLSearchParams();
  if (item.layer !== 'foundation' && roleActive) {
    params.set('role', item.layer);
    // An empty round means "no specific round", so the next round's type hint never applies.
    params.set('round', item.round ?? '');
  }
  if (item.question) params.set('question', item.question);
  else params.set('type', item.category!);
  return `/practice?${params.toString()}`;
}
