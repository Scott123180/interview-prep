import { type CoachMode, PROVIDER_LABELS } from '@interview-prep/shared';

/** Plain text for the coach screen. */

export const providerName = (provider: string) => (provider === 'fake' ? 'the fake provider' : (PROVIDER_LABELS as Record<string, string>)[provider] ?? provider);
export const runsOn = (ai: { provider: string; model: string; effort: string }) => `Coach runs on ${providerName(ai.provider)} · ${ai.model} · ${ai.effort} effort`;

const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
export const dayOf = (iso: string) => (iso ? DAY.format(new Date(iso)) : '');

/** The message a new conversation starts with, by where it was opened from (T030). */
export function starterFor(mode: CoachMode, from: string | null): string {
  if (mode === 'check-in' && from === 'catch-up') return "I'm behind on my plan. Can we talk through the catch-up options?";
  if (mode === 'check-in') return "Let's review my week.";
  if (mode === 'debrief') return 'How did this session go, and what should I work on?';
  if (mode === 'prep') return 'Help me prepare my answer to this question.';
  return '';
}
