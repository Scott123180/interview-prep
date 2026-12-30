import { type AiUsedInfo, formatAmount, type InboxItem, PROVIDER_LABELS, STAGE_LABELS, type Suggestion } from '@interview-prep/shared';

/** `2027-01-06` → "Jan 6" (", 2027" when not `currentYear`). */
export function dayLabel(day: string, currentYear = new Date().getFullYear()): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(y === currentYear ? {} : { year: 'numeric' }) });
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What applying a suggestion would do, in one line (contracts/ui.md). */
export function suggestionSentence(s: Suggestion, currentYear?: number): string {
  switch (s.kind) {
    case 'new-role':
      return `New role: ${s.company} · ${s.title}${s.levelName ? ` · ${s.levelName}` : ''} (${s.track.toUpperCase()})`;
    case 'stage':
      return `Move to ${STAGE_LABELS[s.stage]}`;
    case 'round':
      return `Add round: ${s.name}${s.date ? `, ${dayLabel(s.date, currentYear)}` : ''}`;
    case 'contact':
      return `Add contact: ${s.name}${s.relation ? ` (${s.relation})` : ''}${s.email ? ` · ${s.email}` : ''}`;
    case 'level-name':
      return `Set their level name: ${s.levelName}`;
    case 'questions':
      return plural(s.questions.length, 'interview question');
    case 'note':
      return `Add note: ${s.text}`;
    case 'story-candidate':
      return `Story: ${s.title}${s.competencies.length > 0 ? ` (${s.competencies.join(', ')})` : ''}`;
    case 'offer':
      return offerSentence(s, currentYear);
  }
}

/** "Offer terms: base 230,000 · bonus 10% · 0.08% options · decide by Jan 24" (contracts/ui.md, 024). */
function offerSentence(s: Extract<Suggestion, { kind: 'offer' }>, currentYear?: number): string {
  const equity = s.equityKind === 'rsu' && s.equityValue !== null ? `${formatAmount(s.equityValue)} RSU`
    : s.equityKind === 'options' && s.equityPercent !== null ? `${s.equityPercent}% options`
      : s.equityKind === 'options' && s.equityShares !== null ? `${formatAmount(s.equityShares)} options` : null;
  const parts = [
    s.base !== null ? `base ${formatAmount(s.base)}` : null, s.bonusPercent !== null ? `bonus ${s.bonusPercent}%` : null, equity,
    s.signOn !== null ? `sign-on ${formatAmount(s.signOn)}` : null, s.decideBy !== null ? `decide by ${dayLabel(s.decideBy, currentYear)}` : null,
  ].filter((p) => p !== null);
  return parts.length === 0 ? 'Offer terms' : `Offer terms: ${parts.join(' · ')}`;
}

const SOURCES: Record<InboxItem['source'], string> = { paste: 'Pasted', drop: 'Dropped file', watch: 'Watch folder' };

/** "Pasted · Dec 21", "Watch folder · notes.txt · Dec 21". */
export function sourceLine(item: Pick<InboxItem, 'source' | 'fileName' | 'received'>, currentYear?: number): string {
  const d = new Date(item.received);
  const day = dayLabel(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, currentYear);
  return [SOURCES[item.source], item.fileName, day].filter(Boolean).join(' · ');
}

/** The provider, model and effort the text goes to (constitution V, FR-013). */
export function aiName(ai: AiUsedInfo): string {
  const provider = ai.provider === 'fake' ? 'the fake provider' : PROVIDER_LABELS[ai.provider];
  return `${provider} (${ai.model}, ${ai.effort} effort)`;
}

export const privacyLine = (ai: AiUsedInfo, sender = "Extract sends an item's text", button = 'Extract') => `${sender} to ${aiName(ai)}. Nothing is sent until you press ${button}.`;

/** The left-out note (FR-012), or empty. */
export const droppedLine = (dropped: number) =>
  dropped === 0 ? '' : `${plural(dropped, 'suggestion')} ${dropped === 1 ? 'was' : 'were'} left out because ${dropped === 1 ? 'its quote is' : 'their quotes are'} not in the text.`;
