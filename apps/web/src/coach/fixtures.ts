import type { CoachHome, ContextSummary, ConversationView, ProposalView } from '@interview-prep/shared';
import { TRIM } from '../plan/fixtures.ts';

/** Test-only data for the coach screen. */

export const AI = { provider: 'fake' as const, model: 'fake-model', effort: 'medium' as const };

export function coachHome(extra: Partial<CoachHome> = {}): CoachHome {
  return {
    library: true, coach: AI, hasPlan: true, conversations: [], offers: [], roles: [{ slug: 'northwind', name: 'Northwind Robotics · Senior EM' }],
    sessions: [{ id: '2026-12-09-behavioral-hiring-manager', label: 'Behavioral mock — Dec 9, 2026', role: 'northwind' }], ...extra,
  };
}

export function summary(extra: Partial<ContextSummary> = {}): ContextSummary {
  return { parts: [], line: 'Only your messages are sent.', chars: 0, unchanged: false, text: '', ai: AI, ...extra };
}

const { option: _option, input: _input, ...PREVIEW } = TRIM;

export function proposal(extra: Partial<ProposalView> = {}): ProposalView {
  return { id: 'c1', message: 1, summary: 'Lighter week 2', state: 'pending', problem: null, warnings: [], preview: { ...PREVIEW, label: 'The coach’s change', summary: 'Lighter week 2' }, change: null, ...extra };
}

export function conversation(extra: Partial<ConversationView> = {}): ConversationView {
  return {
    id: '2026-12-22-ask-how-should-i-plan', file: '/lib/coach/2026-12-22-ask-how-should-i-plan.md', mode: 'ask', title: 'How should I plan?', created: '2026-12-22T10:00:00.000Z',
    updated: '2026-12-22T10:00:05.000Z', issue: null, sources: { plan: false, roles: null, sessions: false, inbox: false, stories: false }, ai: AI, subject: null,
    messages: [
      { who: 'you', at: '2026-12-22T10:00:00.000Z', text: 'How should I plan?', stopped: false },
      { who: 'coach', at: '2026-12-22T10:00:05.000Z', text: 'Stories first.', stopped: false },
    ],
    proposals: [], busy: false, failure: null, canRetry: false, ...extra,
  };
}
