import { type DecidedView, OFFER_STATUS_LABELS, type OffersView } from '@interview-prep/shared';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { getOffers, setOfferStatus } from './api.ts';
import { privacyLine } from './format.ts';
import { NegotiationCard } from './NegotiationCard.tsx';
import { OfferTable } from './OfferTable.tsx';
import { PrioritiesCard } from './PrioritiesCard.tsx';

const editPath = (role: string) => `/offers/${encodeURIComponent(role)}/edit`;

function AddOffer({ view }: { view: OffersView }) {
  const navigate = useNavigate();
  const [role, setRole] = useState(view.roles[0]?.slug ?? '');
  if (view.roles.length === 0) return null;
  return (
    <div className="field field-inline offer-add">
      <label htmlFor="offer-add-role">Add an offer for</label>
      <select id="offer-add-role" className="input select" value={role} onChange={(e) => setRole(e.target.value)}>
        {view.roles.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}
      </select>
      <button type="button" className={view.open.length === 0 ? 'button-primary' : 'button'} onClick={() => void navigate(editPath(role))}>Add offer</button>
    </div>
  );
}

function Missing({ view }: { view: OffersView }) {
  if (view.missing.length === 0) return null;
  return (
    <section className="card" aria-labelledby="offers-missing">
      <h2 id="offers-missing">Roles at the offer stage</h2>
      <ul className="offer-list">
        {view.missing.map((m) => <li key={m.slug}><span>{`${m.company} · ${m.title}`}</span> <Link to={editPath(m.slug)}>Add the offer</Link></li>)}
      </ul>
    </section>
  );
}

const REASON_LABELS = { ...OFFER_STATUS_LABELS, archived: 'Role archived' } as const;

function Decided({ list, onReopen }: { list: readonly DecidedView[]; onReopen: (d: DecidedView) => void }) {
  if (list.length === 0) return null;
  return (
    <section className="card" aria-labelledby="offers-decided">
      <h2 id="offers-decided">Decided offers</h2>
      <ul className="offer-list">
        {list.map((d) => (
          <li key={d.offer.slug}>
            <span>{`${d.head} · ${REASON_LABELS[d.reason]}`}</span>
            {d.reason !== 'archived' && <button type="button" className="button-ghost" aria-label={`Reopen ${d.head}`} onClick={() => onReopen(d)}>Reopen</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Comparison({ view }: { view: OffersView }) {
  if (view.open.length === 0) {
    const empty = view.missing.length === 0 && view.decided.length === 0;
    return empty ? <p className="hint">No offers yet. Add one for a role, or paste an offer letter into the Inbox.</p> : null;
  }
  return (
    <>
      <OfferTable offers={view.open} mixed={view.mixedCurrencies} />
      {view.mixedCurrencies && <p className="hint">Totals are in each offer&apos;s currency and are not converted.</p>}
      <p className="hint">Typed in or pulled from an offer letter in the <Link to="/inbox">Inbox</Link>.</p>
    </>
  );
}

function Issues({ view }: { view: OffersView }) {
  if (view.issues.length === 0) return null;
  return (
    <div className="notice notice-warning">
      <p>Some offer files could not be read</p>
      <ul>{view.issues.map((i) => <li key={`${i.file}-${i.field}`}>{`${i.file}: ${i.field}: ${i.message}`}</li>)}</ul>
    </div>
  );
}

function OffersBody({ view, onReopen }: { view: OffersView; onReopen: (d: DecidedView) => void }) {
  if (!view.library) return <p className="notice notice-warning">Choose a library folder in Settings first. <Link to="/settings">Open Settings</Link></p>;
  return (
    <>
      <Issues view={view} />
      <Comparison view={view} />
      <AddOffer view={view} />
      <Missing view={view} />
      <div className="offer-cards">
        <PrioritiesCard initial={view.priorities} />
        <NegotiationCard steps={view.steps} offers={view.open} />
      </div>
      <Decided list={view.decided} onReopen={onReopen} />
      <p className="hint">{privacyLine(view.coach, view.extraction)}</p>
    </>
  );
}

/** Offers (`/offers`, wireframe `#offers`): compare offers, priorities, negotiation steps. */
export function OffersScreen() {
  useDocumentTitle('Offers');
  const passed = (useLocation().state as { status?: string } | null)?.status ?? '';
  const { state, reload } = useApi(getOffers);
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);
  async function reopen(d: DecidedView) {
    const result = await setOfferStatus(d.offer.slug, 'open');
    setStatus(result.ok ? { text: `Reopened ${d.head}.`, error: false } : { text: result.error.message, error: true });
    if (result.ok) reload();
  }
  return (
    <section className="screen" aria-labelledby="screen-title">
      <div className="screen-header">
        <h1 id="screen-title">Offers</h1>
        <Link to="/coach?mode=offers" className="button">Practice the negotiation</Link>
      </div>
      <p role="status" className={status?.error ? 'status status-error' : 'status'}>{status?.text ?? passed}</p>
      {state.kind === 'loading' && <p className="hint">Loading your offers…</p>}
      {state.kind === 'error' && <p role="alert" className="status status-error">{state.error.message}</p>}
      {state.kind === 'ok' && <OffersBody view={state.data} onReopen={(d) => void reopen(d)} />}
    </section>
  );
}
