import { type InboxItem, type InboxRole, needsItemRole } from '@interview-prep/shared';
import { useId, useState } from 'react';
import type { Act } from './actions.ts';
import { extractItem, setItemDismissed, setItemRole } from './api.ts';
import { droppedLine, sourceLine } from './format.ts';
import { SuggestionRow } from './SuggestionRow.tsx';

interface Props {
  item: InboxItem;
  roles: InboxRole[];
  busy: boolean;
  act: Act;
  /** The first waiting item carries the screen's primary action (FR-028). */
  primary: boolean;
}

/** The roles to offer: active ones plus the item's own even when archived. */
const offered = (roles: InboxRole[], current: string | null) => roles.filter((r) => !r.archived || r.slug === current);

/** One waiting item: what it is about, Extract, its suggestions, Dismiss item (FR-010–FR-024). */
export function ItemCard({ item, roles, busy, act, primary }: Props) {
  const headingId = useId();
  const [confirming, setConfirming] = useState(false);
  const [failure, setFailure] = useState<string>();
  const pending = item.suggestions.some((s) => s.state === 'pending');
  // Extract is primary until the item is read; then its first appliable suggestion is.
  const primarySuggestion = primary && item.extraction ? item.suggestions.find((s) => s.state === 'pending' && s.kind !== 'questions' && !(needsItemRole(s.kind) && item.role === null))?.id : undefined;
  async function extract() {
    setConfirming(false);
    const error = await act(() => extractItem(item.id), `Read “${item.title}”.`);
    setFailure(error?.code === 'ai_failed' ? error.message : undefined);
  }
  const extractLabel = item.extraction ? 'Extract again' : 'Extract suggestions';
  return (
    <article className="card inbox-item" aria-labelledby={headingId}>
      <div className="inbox-item-header">
        <div>
          <h3 id={headingId}>{item.title}</h3>
          <p className="hint">{sourceLine(item)}</p>
        </div>
        <div className="field field-inline">
          <label htmlFor={`${headingId}-role`}>About</label>
          <select id={`${headingId}-role`} className="input select" value={item.role ?? ''} disabled={busy}
            onChange={(e) => void act(() => setItemRole(item.id, e.target.value || null), e.target.value ? `“${item.title}” is about ${e.target.selectedOptions[0]?.text ?? ''}.` : `“${item.title}” is about no role.`)}>
            <option value="">No role</option>
            {offered(roles, item.role).map((r) => <option key={r.slug} value={r.slug}>{`${r.company} · ${r.title}`}</option>)}
          </select>
        </div>
      </div>
      {item.extraction?.summary && <p>{item.extraction.summary}</p>}
      {item.roleQuote && <p className="hint">{`About this role because: “${item.roleQuote}”`}</p>}
      {failure && (
        <div role="alert" className="notice-warning">
          <p>{failure}</p>
          <button type="button" className="button" disabled={busy} onClick={() => void extract()}>Try again</button>
        </div>
      )}
      {item.extraction && droppedLine(item.extraction.dropped) && <p className="hint">{droppedLine(item.extraction.dropped)}</p>}
      {item.extraction && item.suggestions.length === 0 && <p className="hint">Nothing to suggest from this text.</p>}
      {item.suggestions.length > 0 && (
        <ul className="plain-list suggestion-list" aria-label="Suggestions">
          {item.suggestions.map((s) => <SuggestionRow key={s.id} item={item} suggestion={s} busy={busy} act={act} primary={s.id === primarySuggestion} />)}
        </ul>
      )}
      {confirming ? (
        <div className="confirm">
          <p>Replace pending suggestions?</p>
          <div className="actions">
            <button type="button" className="button-primary" disabled={busy} onClick={() => void extract()}>Extract again</button>
            <button type="button" className="button" onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <div className="actions">
          {!failure && <button type="button" className={primary && !item.extraction ? 'button-primary' : 'button'} disabled={busy} onClick={() => (item.extraction && pending ? setConfirming(true) : void extract())}>{extractLabel}</button>}
          <button type="button" className="button-ghost" disabled={busy} onClick={() => void act(() => setItemDismissed(item.id, true), `Dismissed “${item.title}”.`)}>Dismiss item</button>
        </div>
      )}
      <details>
        <summary>Show text</summary>
        <pre className="inbox-text">{item.text}</pre>
      </details>
    </article>
  );
}
