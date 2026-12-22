import { type AiUsedInfo as AiUsed, type Brief, PROVIDER_LABELS } from '@interview-prep/shared';

/** "Researched today" / "1 day ago" / "N days ago" (contracts/ui.md summary row). */
export function ageText(days: number): string {
  if (days <= 0) return 'Researched today';
  return `Researched ${days} ${days === 1 ? 'day' : 'days'} ago`;
}

/** "Claude · claude-opus-5-5 · medium". */
export function aiText(ai: AiUsed): string {
  const provider = ai.provider === 'fake' ? 'Fake provider' : PROVIDER_LABELS[ai.provider];
  return `${provider} · ${ai.model} · ${ai.effort}`;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** "5 sections · 7 sources · researched Dec 22". */
export function summaryText(brief: Brief): string {
  const day = new Date(brief.generatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${plural(brief.sections.length, 'section')} · ${plural(brief.sources.length, 'source')} · researched ${day}`;
}

/** How many distinct sources a list of findings cites. */
export function sourceCount(findings: readonly { sources: readonly number[] }[]): number {
  return new Set(findings.flatMap((f) => f.sources)).size;
}

/** "Researching Northwind… 1:05". */
export function runningText(company: string, ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `Researching ${company}… ${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export { plural };
