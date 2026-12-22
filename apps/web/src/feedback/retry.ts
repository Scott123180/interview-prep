import type { PracticeSetup } from '@interview-prep/shared';

/** "Retry this question": Practice prefilled through 006's `?question` and `{ setup }` (FR-018, D-099). */
export function retryLink(setup: PracticeSetup, questionId: string, exists: boolean): { to: string; state: { setup: PracticeSetup } } {
  const base = { ...setup, length: { kind: 'questions', count: 1 } as const, feedback: 'end' as const };
  if (!exists) return { to: '/practice', state: { setup: { ...base, source: { kind: 'category' } } } };
  return { to: `/practice?${new URLSearchParams({ question: questionId }).toString()}`, state: { setup: { ...base, source: { kind: 'question', question: questionId } } } };
}
