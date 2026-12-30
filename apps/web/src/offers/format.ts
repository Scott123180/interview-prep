import { type AiUsedInfo, formatAmount, type Offer, PROVIDER_LABELS, shortDay, type YearOne } from '@interview-prep/shared';

/** Text for the Offers screen (specs/024-offers/contracts/ui.md). */

/** "245,000", with the currency code when it is not USD or when the offers mix currencies. */
export function money(n: number | null, currency: string, mixed: boolean): string {
  if (n === null) return '—';
  return currency !== 'USD' || mixed ? `${formatAmount(n)} ${currency}` : formatAmount(n);
}

/** The Year 1 cell: the bold total, "+ options", and a hint when a long cliff keeps RSUs out. */
export function yearOneText(y: YearOne, currency: string, mixed: boolean): { total: string; extra: string; hint: string } {
  return { total: money(y.cash, currency, mixed), extra: y.cash !== null && y.options ? ' + options' : '', hint: y.cash !== null && y.rsu === 'cliff' ? 'no RSUs vest in year 1' : '' };
}

/** "Jan 24 · 6 days left", "Jan 18 · today", "Jan 10 · passed". */
export function decideText(day: string | null, daysLeft: number | null): string {
  if (day === null || daysLeft === null) return '—';
  if (daysLeft < 0) return `${shortDay(day)} · passed`;
  if (daysLeft === 0) return `${shortDay(day)} · today`;
  return `${shortDay(day)} · ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`;
}

/** "Payments core, 9"; "Team match still to come" while the team is not chosen. */
export function teamText(o: Pick<Offer, 'team' | 'teamMatch'>): string {
  const { name = null, size = null } = o.team ?? {};
  const team = name !== null && size !== null ? `${name}, ${size}` : name ?? (size !== null ? `${size} people` : null);
  if (!o.teamMatch) return team ?? '—';
  return team ? `${team} · team match still to come` : 'Team match still to come';
}

const providerName = (provider: string) => (provider === 'fake' ? 'the fake provider' : (PROVIDER_LABELS as Record<string, string>)[provider] ?? provider);

const STAY = 'Offer terms stay in your library folder.';
const coachLine = (coach: Pick<AiUsedInfo, 'provider'>) => `They go to ${providerName(coach.provider)} only when you talk to the coach with Offers turned on`;

/** The offer form's privacy line: what you type goes to the coach provider only. */
export const formPrivacyLine = (coach: Pick<AiUsedInfo, 'provider'>) => `${STAY} ${coachLine(coach)}.`;

/** Where offer terms go (research R8, constitution V). */
export function privacyLine(coach: Pick<AiUsedInfo, 'provider'>, extraction: Pick<AiUsedInfo, 'provider'>): string {
  return `${STAY} ${coachLine(coach)}, and to ${providerName(extraction.provider)} when you press Extract on an offer letter.`;
}
