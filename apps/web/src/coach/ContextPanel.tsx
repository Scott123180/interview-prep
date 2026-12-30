import type { CoachHome, CoachMode, CoachSources, CoachSubject, ContextSummary } from '@interview-prep/shared';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getContext } from './api.ts';
import { providerName, runsOn } from './format.ts';

/** "The coach can see" (wireframe `coach` note 3, FR-007 to FR-010): toggles and exactly what is sent. */

interface Props {
  mode: CoachMode;
  subject: CoachSubject | null;
  sources: CoachSources;
  onChange: (sources: CoachSources) => void;
  home: CoachHome;
  conversation: string | undefined;
  /** Changes after each reply, so `unchanged` is read again. */
  refresh: number;
  disabled: boolean;
}

function useSummary({ mode, subject, sources, conversation, refresh }: Props): ContextSummary | null {
  const [summary, setSummary] = useState<ContextSummary | null>(null);
  const key = JSON.stringify({ mode, subject, sources, conversation, refresh });
  useEffect(() => {
    let active = true;
    void getContext({ mode, subject, sources, ...(conversation ? { conversation } : {}) }).then((r) => active && r.ok && setSummary(r.data));
    return () => {
      active = false;
    };
    // `key` names everything the summary depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return summary;
}

function RoleChoices({ sources, onChange, home, disabled }: Pick<Props, 'sources' | 'onChange' | 'home' | 'disabled'>) {
  const picked = sources.roles ?? [];
  if (sources.roles === null) return null;
  if (home.roles.length === 0) return <p className="hint">No active roles.</p>;
  const toggle = (slug: string, on: boolean) => onChange({ ...sources, roles: on ? [...picked, slug] : picked.filter((s) => s !== slug) });
  return (
    <div role="group" aria-label="Which roles" className="coach-roles">
      {home.roles.map((r) => (
        <label key={r.slug} className="check">
          <input type="checkbox" checked={picked.includes(r.slug)} disabled={disabled} onChange={(e) => toggle(r.slug, e.target.checked)} /> {r.name}
        </label>
      ))}
    </div>
  );
}

export function ContextPanel(props: Props) {
  const { sources, onChange, home, disabled } = props;
  const summary = useSummary(props);
  const flag = (key: 'plan' | 'sessions' | 'inbox' | 'stories' | 'offers', label: string) => (
    <label className="check">
      <input type="checkbox" checked={sources[key] === true} disabled={disabled} onChange={(e) => onChange({ ...sources, [key]: e.target.checked })} /> {label}
    </label>
  );
  return (
    <aside className="card coach-context" aria-labelledby="coach-context-title">
      <h2 id="coach-context-title">The coach can see</h2>
      {flag('plan', 'Prep plan')}
      <label className="check">
        <input type="checkbox" checked={sources.roles !== null} disabled={disabled}
          onChange={(e) => onChange({ ...sources, roles: e.target.checked ? home.roles.map((r) => r.slug) : null })} /> Roles
      </label>
      <RoleChoices sources={sources} onChange={onChange} home={home} disabled={disabled} />
      {flag('sessions', 'Recent sessions and reports')}
      {flag('inbox', 'Inbox items')}
      {flag('stories', 'Story bank')}
      {flag('offers', 'Offers and priorities')}
      {sources.offers === true && <p className="hint">{`Offer terms go to ${providerName((summary?.ai ?? home.coach).provider)} with your next message.`}</p>}
      {summary && (
        <>
          <p className="coach-sent">{summary.line}</p>
          {summary.unchanged && <p className="hint">unchanged since your last message</p>}
          {summary.text && (
            <details>
              <summary>See exactly what is sent</summary>
              <pre className="coach-context-text">{summary.text}</pre>
            </details>
          )}
        </>
      )}
      <p className="hint">{runsOn(summary?.ai ?? home.coach)} · <Link to="/settings">Change</Link></p>
    </aside>
  );
}
