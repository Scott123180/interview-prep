import type { CollectionSummary } from '@interview-prep/shared';
import { useState } from 'react';
import { updateCollection } from './api.ts';
import { plural } from './format.ts';

interface SelectionBarProps {
  selected: readonly string[];
  /** Hand-made collections the selection can be added to. */
  targets: readonly CollectionSummary[];
  /** The open collection, when the selection can be removed from it. */
  current: CollectionSummary | undefined;
  onDone: (message: string, isError?: boolean) => void;
}

/** Actions on the selected rows: add to a collection, or remove from the open one (FR-027). */
export function SelectionBar({ selected, targets, current, onDone }: SelectionBarProps) {
  const [target, setTarget] = useState('');
  const chosen = targets.find((t) => t.id === target) ?? targets[0];
  async function change(collection: CollectionSummary, key: 'add' | 'remove') {
    const result = await updateCollection(collection.id, { [key]: [...selected] });
    if (!result.ok) return onDone(result.error.message, true);
    const verb = key === 'add' ? 'Added' : 'Removed';
    onDone(`${verb} ${plural(selected.length, 'question')} ${key === 'add' ? 'to' : 'from'} "${collection.name}".`);
  }
  return (
    <div className="selection-bar" role="group" aria-label="Selected questions">
      <span>{`${selected.length} selected`}</span>
      {chosen && (
        <>
          <label htmlFor="selection-target" className="visually-hidden">Collection</label>
          <select id="selection-target" className="input select" value={chosen.id} onChange={(e) => setTarget(e.target.value)}>
            {targets.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button type="button" className="button" onClick={() => void change(chosen, 'add')}>Add to collection</button>
        </>
      )}
      {!chosen && !current && <span className="hint">Create a collection on the Collections tab to group questions.</span>}
      {current && <button type="button" className="button" onClick={() => void change(current, 'remove')}>Remove from collection</button>}
    </div>
  );
}
