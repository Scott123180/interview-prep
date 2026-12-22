import type { FindingKind, ResearchView, RoleDetail } from '@interview-prep/shared';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { dataOf, useApi } from '../api/useApi.ts';
import { actOnFinding, getResearch } from './research/api.ts';
import { HintNote } from './research/HintNote.tsx';
import { useLatest } from './research/ResearchPanel.tsx';
import { shortDate } from './format.ts';
import { LevelCard } from './LevelCard.tsx';

function Card({ id, title, empty, slug, children }: { id: string; title: string; empty: boolean; slug: string; children: ReactNode }) {
  return (
    <section className="card" aria-labelledby={`role-${id}-title`}>
      <h2 id={`role-${id}-title`}>{title}</h2>
      {empty ? <p className="hint">Nothing yet. <Link to={`/roles/${encodeURIComponent(slug)}/edit`}>Edit details</Link></p> : children}
    </section>
  );
}

/** Rounds by date (undated last), done ones checked (wireframe `role` note 3). */
function Rounds({ rounds }: { rounds: RoleDetail['role']['rounds'] }) {
  const sorted = [...rounds].sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'));
  return (
    <ul className="plain-list role-rounds">
      {sorted.map((r, i) => <li key={i}>{`${r.done ? '✓ ' : ''}${r.name}${r.date ? ` · ${shortDate(r.date)}` : ''}`}</li>)}
    </ul>
  );
}

/** Pending level and process hints from the role's research brief (018 FR-024, D-294). */
function useHints(slug: string) {
  const loaded = dataOf(useApi(() => getResearch(slug), slug).state);
  const [view, setView] = useLatest<ResearchView | undefined>(loaded);
  const brief = view?.brief;
  const note = (kind: 'level' | 'process', label: string) => {
    const hint = brief?.suggestions[kind];
    if (!brief || hint?.state !== 'pending') return null;
    const dismiss = async (k: FindingKind) => {
      const result = await actOnFinding(slug, k, 'dismiss');
      if (result.ok) setView(result.data);
    };
    return <HintNote label={label} hint={hint} sources={brief.sources} onDismiss={() => void dismiss(kind)} />;
  };
  return { level: note('level', 'Level hint from research'), process: note('process', 'Process hint from research') };
}

/** The Overview tab: Level card, interview process, job description, people, links and notes (FR-013). */
export function OverviewPanel({ detail, onUpdate }: { detail: RoleDetail; onUpdate: (detail: RoleDetail) => void }) {
  const { role } = detail;
  const slug = role.slug;
  const hints = useHints(slug);
  return (
    <div className="role-overview">
      <div className="role-column">
        <LevelCard detail={detail} onUpdate={onUpdate} />
        {hints.level}
      </div>
      <div className="role-column">
        <Card id="process" title="Interview process" empty={role.rounds.length === 0} slug={slug}><Rounds rounds={role.rounds} /></Card>
        {hints.process}
      </div>
      <Card id="jd" title="Job description" empty={role.jobDescription === null} slug={slug}><p className="pre-wrap">{role.jobDescription}</p></Card>
      <Card id="people" title="People" empty={role.contacts.length === 0} slug={slug}>
        <ul className="plain-list">{role.contacts.map((c, i) => <li key={i}>{[c.name, c.relation, c.email].filter(Boolean).join(' · ')}</li>)}</ul>
      </Card>
      <Card id="links" title="Links" empty={role.links.length === 0} slug={slug}>
        <ul className="plain-list">{role.links.map((l, i) => <li key={i}><a href={l.url} target="_blank" rel="noreferrer">{l.label}</a></li>)}</ul>
      </Card>
      <Card id="notes" title="Notes" empty={role.notes === null && role.lesson === null} slug={slug}>
        {role.notes && <p className="pre-wrap">{role.notes}</p>}
        {role.lesson && <p>{`Lesson: ${role.lesson}`}</p>}
      </Card>
    </div>
  );
}
