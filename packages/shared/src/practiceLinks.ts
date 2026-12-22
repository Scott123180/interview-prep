import { FOUNDATION } from './plan.ts';

/** What a plan item or pick names for Practice (012 research R9, D-183, D-189). */
export interface PracticeTarget {
  layer: string;
  question: string | null;
  category: string | null;
  round: string | null;
}

/**
 * The Practice prefill, in address order: the role and its round (empty for "no specific round",
 * so the next round's type hint never applies) for active role work, then the question or type.
 * Null when there is nothing to practice.
 */
export function practiceParams(target: PracticeTarget, roleActive = true): Record<string, string> | null {
  if (!target.question && !target.category) return null;
  const params: Record<string, string> = {};
  if (target.layer !== FOUNDATION && roleActive) {
    params.role = target.layer;
    params.round = target.round ?? '';
  }
  if (target.question) params.question = target.question;
  else params.type = target.category!;
  return params;
}
