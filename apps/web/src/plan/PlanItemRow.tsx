import type { ItemState, ItemView, LayerView } from '@interview-prep/shared';
import { Link } from 'react-router';
import { itemFacts } from './format.ts';
import { linkLabel, practiceLink, storyLink } from './links.ts';

export type SetStatus = (id: string, status: ItemState) => void;

/** An item's practice link, for its role only when that role is still active. */
export function itemLink(item: ItemView, layers: readonly LayerView[]): string | null {
  const layer = layers.find((l) => l.id === item.layer);
  return storyLink(item) ?? practiceLink(item, layer?.roleState === 'active' || layer?.kind === 'foundation');
}

function State({ item, link, busy, onStatus }: { item: ItemView; link: string | null; busy: boolean; onStatus: SetStatus }) {
  if (item.status === 'done') {
    return (
      <span className="item-state">
        <span className="status-success">✓ Done</span>
        {item.session && <> <Link to={`/history/${encodeURIComponent(item.session)}`}>session</Link></>}
        {item.doneBy === 'you' && <button type="button" className="button button-small" disabled={busy} onClick={() => onStatus(item.id, 'todo')} aria-label={`Not done: ${item.title}`}>Not done</button>}
      </span>
    );
  }
  if (item.status === 'skipped') {
    return (
      <span className="item-state">
        <span className="hint">Skipped</span>
        <button type="button" className="button button-small" disabled={busy} onClick={() => onStatus(item.id, 'todo')} aria-label={`Restore: ${item.title}`}>Restore</button>
      </span>
    );
  }
  return (
    <span className="item-state">
      {link && <Link to={link} className="button button-small" aria-label={`${linkLabel(item)}: ${item.title}`}>{linkLabel(item)}</Link>}
      <button type="button" className="button button-small" disabled={busy} onClick={() => onStatus(item.id, 'done')} aria-label={`Mark done: ${item.title}`}>Done</button>
      <button type="button" className="button button-small" disabled={busy} onClick={() => onStatus(item.id, 'skipped')} aria-label={`Skip: ${item.title}`}>Skip</button>
    </span>
  );
}

/** One plan item (contracts/ui.md, Item). */
export function PlanItemRow({ item, layers, busy, onStatus }: { item: ItemView; layers: readonly LayerView[]; busy: boolean; onStatus: SetStatus }) {
  const name = (id: string) => layers.find((l) => l.id === id)?.name ?? id;
  const showQuestion = item.questionTitle && item.questionTitle !== item.title;
  return (
    <li className={`plan-item plan-item-${item.status}`}>
      <div className="plan-item-main">
        <span className="tag">{name(item.layer)}</span>
        {item.also.length > 0 && <span className="tag tag-muted">{`also counts: ${item.also.map(name).join(', ')}`}</span>}
        <span className="plan-item-title">{item.title}{showQuestion && <span className="hint">{` · ${item.questionTitle}`}</span>}</span>
        <span className="hint">{itemFacts(item)}</span>
      </div>
      <p className="hint plan-item-reason">{item.reason}</p>
      {item.condition && <p className="hint">{`If: ${item.condition}`}</p>}
      <State item={item} link={itemLink(item, layers)} busy={busy} onStatus={onStatus} />
    </li>
  );
}
