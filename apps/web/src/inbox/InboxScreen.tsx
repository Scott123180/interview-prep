import type { AddItemRequest, InboxItem, InboxView } from '@interview-prep/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useDocumentTitle } from '../shell/index.ts';
import type { Act } from './actions.ts';
import { AddPanel } from './AddPanel.tsx';
import { addItem, getInbox, setItemDismissed } from './api.ts';
import { ChangesPanel } from './ChangesPanel.tsx';
import { sourceLine } from './format.ts';
import { ItemCard } from './ItemCard.tsx';

/** Files saved into the watched folder appear without a reload (D-138). */
const REFRESH_MS = 10_000;

function Problems({ issues }: { issues: InboxView['issues'] }) {
  if (issues.length === 0) return null;
  return (
    <section className="notice-warning" aria-label="Inbox problems">
      <p>Some inbox files could not be read. Fix or remove them:</p>
      <ul className="issue-list">{issues.map((i) => <li key={`${i.file}-${i.field}`}>{`${i.file}: ${i.field}: ${i.message}`}</li>)}</ul>
    </section>
  );
}

function DoneList({ items, busy, act }: { items: InboxItem[]; busy: boolean; act: Act }) {
  return (
    <section className="inbox-section" aria-labelledby="inbox-done">
      <h2 id="inbox-done">Done</h2>
      {items.length === 0 ? <p className="hint">Items with nothing left to decide move here.</p> : (
        <ul className="plain-list change-list">
          {items.map((item) => (
            <li key={item.id} className="change-row">
              <span>{item.title}</span>
              <span className="hint">{sourceLine(item)}</span>
              <span className="suggestion-outcome">{item.status === 'dismissed' ? 'Dismissed' : 'Processed'}</span>
              {item.status === 'dismissed' && <button type="button" className="button-ghost" disabled={busy} aria-label={`Restore ${item.title}`} onClick={() => void act(() => setItemDismissed(item.id, false), `Restored “${item.title}”.`)}>Restore</button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Inbox (wireframe `context-inbox`): add context, extract suggestions, apply or dismiss them with Undo. */
export function InboxScreen() {
  useDocumentTitle('Inbox');
  const [view, setView] = useState<InboxView>();
  const [loadError, setLoadError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ text: string; error: boolean }>({ text: '', error: false });
  // A refresh that started before the last shown answer is dropped, so a slow refresh never hides an applied change.
  const sequence = useRef({ next: 0, shown: -1 });
  const show = useCallback((n: number, next: InboxView) => {
    if (n <= sequence.current.shown) return;
    sequence.current.shown = n;
    setView(next);
  }, []);
  const refresh = useCallback(() => {
    const n = sequence.current.next++;
    void getInbox().then((result) => {
      if (result.ok) show(n, result.data);
      else setLoadError(result.error.message);
    });
  }, [show]);
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  const act: Act = async (request, done) => {
    setBusy(true);
    setStatus({ text: done.startsWith('Read ') ? 'Reading the text… this can take a minute.' : '', error: false });
    const result = await request();
    setBusy(false);
    if (result.ok) {
      show(sequence.current.next++, result.data);
      setStatus({ text: done, error: false });
      return undefined;
    }
    setStatus({ text: result.error.message, error: true });
    return result.error;
  };
  const add = async (requests: AddItemRequest[], what: string) => {
    for (const r of requests) if (await act(() => addItem(r), `Added ${what}. Press Extract suggestions to read it.`)) return false;
    return true;
  };

  const waiting = view?.items.filter((i) => i.status === 'new') ?? [];
  const done = view?.items.filter((i) => i.status !== 'new') ?? [];
  return (
    <section className="screen" aria-labelledby="screen-title">
      <div className="screen-header">
        <div>
          <h1 id="screen-title">Inbox</h1>
          <p className="lead">Drop anything. The coach sorts it out.</p>
        </div>
      </div>
      <p role="status" className={status.error ? 'status status-error' : 'status'}>{status.text}</p>
      {!view && !loadError && <p className="hint">Loading your inbox…</p>}
      {!view && loadError && <p role="alert" className="status status-error">{loadError}</p>}
      {view && !view.library && <p className="hint">Choose a library folder in Settings to use the inbox. <Link to="/settings">Settings</Link></p>}
      {view?.library && (
        <>
          <AddPanel folder={view.folder ?? ''} extraction={view.extraction} busy={busy} primary={waiting.length === 0} onAdd={add} />
          <Problems issues={view.issues} />
          <section className="inbox-section" aria-labelledby="inbox-waiting">
            <h2 id="inbox-waiting">Needs your OK</h2>
            {waiting.length === 0 ? <p className="hint">Nothing waiting. Add an email, a job posting or notes above.</p>
              : waiting.map((item, i) => <ItemCard key={item.id} item={item} roles={view.roles} busy={busy} act={act} primary={i === 0} />)}
          </section>
          <DoneList items={done} busy={busy} act={act} />
          <ChangesPanel changes={view.changes} busy={busy} act={act} />
          <p className="hint">Calendar and email connectors may come later, optional and off by default.</p>
        </>
      )}
    </section>
  );
}
