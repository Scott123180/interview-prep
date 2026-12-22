import { type Parts, PICK_LIMITS, READINESS_LABEL_TEXT, type ReadinessView, WEEKDAY_LABELS, weakestReadiness } from '@interview-prep/shared';
import { type Candidate, daysUntil } from './candidates.ts';
import type { PickContext } from './context.ts';
import { readinessRows } from './readinessRows.ts';

/** Plain template reasons (FR-005): concrete facts, most important first, at most 3. */

const MAX = 3;

/** `2026-12-23` → "Dec 23". */
export function shortDay(day: string): string {
  return new Date(`${day}T00:00:00.000Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function roundReason(c: Candidate, ctx: PickContext): string | null {
  if (!c.round) return null;
  const company = ctx.roles.find((r) => r.slug === c.layer)?.company ?? c.layer;
  const days = daysUntil(ctx.today, c.round.date);
  const when = days === 0 ? 'today' : days === 1 ? `tomorrow (${shortDay(c.round.date)})` : `in ${days} days (${shortDay(c.round.date)})`;
  return `${company}’s ${c.round.name} is ${when}.`;
}

function planReason(c: Candidate, parts: Parts): string {
  if (c.day === null) return 'It’s on this week’s plan.';
  if (parts.day === 15) return 'It’s on your plan for today.';
  if (parts.day === 10) return `It was planned for ${WEEKDAY_LABELS[c.day]} and is still to do.`;
  return `It’s on this week’s plan for ${WEEKDAY_LABELS[c.day]}.`;
}

function mainReason(c: Candidate, parts: Parts, ctx: PickContext): string | null {
  if (c.source === 'plan') return planReason(c, parts);
  if (c.source === 'dimension' && c.dimension) {
    const typeName = ctx.catalog.categories.find((t) => t.id === c.type)?.name ?? c.type;
    return `${c.dimension.name} scored ${c.dimension.score} of 5 in your ${typeName} session on ${shortDay(c.dimension.day)}.`;
  }
  if (c.source === 'story') return storyReason(c);
  return c.source === 'question' ? 'You haven’t practiced this question yet.' : null;
}

function storyReason(c: Candidate): string | null {
  if (!c.story) return null;
  if ('gap' in c.story) return `Gap in your story coverage: no story shows ${c.story.gap} yet.`;
  return c.story.days === null ? 'You haven’t rehearsed this story yet.' : `You last rehearsed this story ${c.story.days} days ago.`;
}

function readinessReason(row: ReadinessView | null): string | null {
  return row && row.label !== 'on-track' ? `${row.categoryName} readiness: ${READINESS_LABEL_TEXT[row.label]}.` : null;
}

export function reasonsOf(c: Candidate, parts: Parts, ctx: PickContext): string[] {
  const readiness = readinessReason(weakestReadiness(readinessRows(c, ctx.plan.readiness)));
  const balance = parts.balance ? `It keeps the foundation at ${ctx.plan.rules.foundationFloor}% or more of this week.` : null;
  return [roundReason(c, ctx), mainReason(c, parts, ctx), readiness, balance].filter((r): r is string => r !== null).slice(0, MAX)
    // A saved reason longer than the file allows would make picks.yaml unreadable (contracts/files.md).
    .map((r) => (r.length > PICK_LIMITS.reasonLength ? `${r.slice(0, PICK_LIMITS.reasonLength - 1)}…` : r));
}
