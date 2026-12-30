import { type CoachMode, PROVIDER_LABELS } from '@interview-prep/shared';

/** Plain text for the coach screen. */

export const providerName = (provider: string) => (provider === 'fake' ? 'the fake provider' : (PROVIDER_LABELS as Record<string, string>)[provider] ?? provider);
export const runsOn = (ai: { provider: string; model: string; effort: string }) => `Coach runs on ${providerName(ai.provider)} · ${ai.model} · ${ai.effort} effort`;

const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
export const dayOf = (iso: string) => (iso ? DAY.format(new Date(iso)) : '');

/** The Offers and negotiation starters, by the step they were opened from (024, contracts/ui.md). */
function offersStarter(from: string | null, company: string | null): string {
  const their = company ? `my ${company} recruiter` : 'the recruiter';
  if (from === 'draft') return `Draft a short, friendly email to ${their} asking for one more week to decide, so I can weigh my other offer.`;
  if (from === 'roleplay') return `Let's role-play my call with the ${company ? `${company} ` : ''}recruiter. You play the recruiter; I'll open with my counter. Stay in character until I say "feedback".`;
  if (from === 'team') return `Give me questions to ask each team in the ${company ? `${company} ` : ''}team match.`;
  return 'Help me compare my offers against what matters to me.';
}

/** The message a new conversation starts with, by where it was opened from (T030); `company` names an offer's company. */
export function starterFor(mode: CoachMode, from: string | null, company: string | null = null): string {
  if (mode === 'offers') return offersStarter(from, company);
  if (mode === 'check-in' && from === 'catch-up') return "I'm behind on my plan. Can we talk through the catch-up options?";
  if (mode === 'check-in') return "Let's review my week.";
  if (mode === 'debrief') return 'How did this session go, and what should I work on?';
  if (mode === 'prep') return 'Help me prepare my answer to this question.';
  return '';
}
