import { DESIGN_COMMENT_MAX, type DesignView, formatClock, type Grade, type ReportDesign } from '@interview-prep/shared';
import type { PromptLoader } from '../ai/index.ts';

const DESIGN_PROMPT_ID = 'grader/design';
const MAX_COMMENTS = 6;
const STATE_LABEL = { done: 'done', current: 'last phase', skipped: 'skipped', upcoming: 'not reached' } as const;

const clip = (text: string) => (text.length > DESIGN_COMMENT_MAX ? `${text.slice(0, DESIGN_COMMENT_MAX - 1)}…` : text);
const reached = (p: DesignView['phases'][number]) => p.state === 'done' || p.state === 'current';

/** The grader request's `design` section: phase timeline, final diagram text, notes (FR-020); empty for other sessions. */
export async function designRequest(loader: PromptLoader, design: DesignView | undefined): Promise<string> {
  if (!design) return '';
  const phases = design.phases.map((p) => `- ${p.name}: ${formatClock(p.usedMs)} used of ${formatClock(p.budgetMs)} (${STATE_LABEL[p.state]}), id ${p.id}`).join('\n');
  return loader.render(DESIGN_PROMPT_ID, { phases, diagram: design.diagram, notes: design.notes.trim() || '(no notes)' });
}

/** The report's per-phase review and diagram comments: every phase in order, comments only for known phases (FR-021). */
export function checkDesign(design: DesignView, graded: Pick<Grade, 'phases' | 'diagramComments'>): ReportDesign {
  const comments = new Map((graded.phases ?? []).map((p) => [p.id, p.comment.trim()]));
  return {
    phases: design.phases.map((p) => ({ id: p.id, name: p.name, budget: Math.round(p.budgetMs / 1000), used: Math.round(p.usedMs / 1000), reached: reached(p), comment: clip(comments.get(p.id) ?? '') })),
    comments: (graded.diagramComments ?? []).map((c) => c.trim()).filter(Boolean).slice(0, MAX_COMMENTS).map(clip),
  };
}
