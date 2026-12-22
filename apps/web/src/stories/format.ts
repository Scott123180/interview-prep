/** `2026-12-21` → "Dec 21, 2026"; null → "never". */
export function lastRehearsedText(day: string | null): string {
  if (!day) return 'never';
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
