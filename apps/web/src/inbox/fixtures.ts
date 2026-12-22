import type { ChangeView, InboxItem, InboxView, Suggestion } from '@interview-prep/shared';

/** Test-only data for the inbox screen. */

export const EMAIL_TEXT = 'Hi Sam, Dana Ruiz, Recruiter at Larkspur. We would like to move you to the screening stage.';

export function suggestion(fields: Record<string, unknown> & { kind: Suggestion['kind'] }, overrides: Partial<Suggestion> = {}): Suggestion {
  return { id: 's1', quote: 'move you to the screening stage', state: 'pending', change: null, collection: null, ...fields, ...overrides } as unknown as Suggestion;
}

export function item(overrides: Partial<InboxItem> = {}): InboxItem {
  return {
    id: '2026-12-21-hi-sam', title: 'Hi Sam, Dana Ruiz', source: 'paste', fileName: null, received: '2026-12-21T10:00:00.000Z', status: 'new',
    role: null, roleQuote: null, extraction: null, suggestions: [], text: EMAIL_TEXT, file: '/lib/inbox/2026-12-21-hi-sam.md', ...overrides,
  };
}

export const EXTRACTED = { at: '2026-12-21T10:01:00.000Z', ai: { provider: 'fake' as const, model: 'claude-opus-5-5', effort: 'low' as const }, summary: 'Recruiter email.', dropped: 0 };

export function change(overrides: Partial<ChangeView> = {}): ChangeView {
  return { id: 'c1', at: '2026-12-21T10:02:00.000Z', item: '2026-12-21-hi-sam', itemTitle: 'Hi Sam, Dana Ruiz', suggestion: 's1', role: 'larkspur', roleName: 'Larkspur · EM', type: 'stage', summary: 'Moved Larkspur to Screening', undoneAt: null, ...overrides };
}

export function view(overrides: Partial<InboxView> = {}): InboxView {
  return {
    library: true, folder: '/lib/inbox', items: [], issues: [], changes: [],
    roles: [{ slug: 'larkspur', company: 'Larkspur', title: 'EM', stage: 'applied', archived: false }],
    extraction: { provider: 'claude', model: 'claude-opus-5-5', effort: 'low' }, ...overrides,
  };
}
