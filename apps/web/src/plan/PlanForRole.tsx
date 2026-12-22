import type { ItemView, PlanBody, PlanView } from '@interview-prep/shared';
import { Link } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { getPlan } from './api.ts';
import { itemFacts } from './format.ts';
import { itemLink } from './PlanItemRow.tsx';
import { linkLabel } from './links.ts';
import { ReadinessRows } from './ReadinessCard.tsx';

const STATE_TEXT = { todo: 'To do', done: '✓ Done', skipped: 'Skipped' } as const;

/** The role's items this week and next (the current week first; the first two weeks before the plan starts; none once it ended). */
function soonItems(plan: PlanBody, slug: string): ItemView[] {
  if (plan.ended) return [];
  const from = Math.max((plan.currentWeek ?? 1) - 1, 0);
  return plan.weeks.slice(from, from + 2).flatMap((w) => w.items.filter((i) => i.layer === slug || i.also.includes(slug)));
}

function Body({ view, slug, company }: { view: PlanView; slug: string; company: string }) {
  const plan = view.plan;
  if (!plan) return <p>No prep plan yet. <Link to="/plan/start">Get started</Link></p>;
  if (!plan.layers.some((l) => l.id === slug)) return <p>{`${company} is not in your plan.`} <Link to="/plan/start">Revise plan</Link></p>;
  const items = soonItems(plan, slug);
  const readiness = plan.readiness.filter((r) => r.layer === slug);
  return (
    <>
      {readiness.length > 0 ? <ReadinessRows rows={readiness} /> : <p className="hint">No readiness targets for this role.</p>}
      <h3>In your plan this week and next</h3>
      {items.length === 0 ? <p className="hint">Nothing planned for this role this week or next.</p> : (
        <ul className="plain-list">
          {items.map((i) => {
            const link = i.status === 'todo' ? itemLink(i, plan.layers) : null;
            return (
              <li key={i.id}>
                {i.title} <span className="hint">{`${itemFacts({ ...i, day: null })} · ${STATE_TEXT[i.status]}`}</span>
                {link && <> <Link to={link} aria-label={`${linkLabel(i)}: ${i.title}`}>{linkLabel(i)}</Link></>}
              </li>
            );
          })}
        </ul>
      )}
      <Link to={`/plan?layer=${encodeURIComponent(slug)}`}>{`Open the plan for ${company}`}</Link>
    </>
  );
}

/** The role page's readiness and plan card (Prep tab; replaces the D-156 placeholder). */
export function PlanForRole({ slug, company }: { slug: string; company: string }) {
  const { state } = useApi(getPlan);
  return (
    <section className="card" aria-labelledby="role-plan-title">
      <h2 id="role-plan-title">Readiness and plan</h2>
      {state.kind === 'loading' && <p className="hint">Loading your plan…</p>}
      {state.kind === 'error' && <p role="alert" className="status status-error">{state.error.message}</p>}
      {state.kind === 'ok' && <Body view={state.data} slug={slug} company={company} />}
    </section>
  );
}
