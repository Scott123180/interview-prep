import { useEffect, useId, useRef, useState } from 'react';

/** One setting that Restore defaults would change: shown as "label: from → to". */
export interface DefaultChange {
  label: string;
  from: string;
  to: string;
}

interface Props {
  changes: DefaultChange[];
  /** Shown instead of the button when nothing differs from the defaults. */
  upToDate: string;
  onRestore: () => void | Promise<void>;
  disabled?: boolean;
}

/** Restore defaults with an inline confirmation that lists what changes (025, D-434). */
export function RestoreDefaults({ changes, upToDate, onRestore, disabled = false }: Props) {
  const [asking, setAsking] = useState(false);
  const titleId = useId();
  const confirmRef = useRef<HTMLButtonElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  useEffect(() => {
    if (asking) confirmRef.current?.focus();
    else if (returnFocus.current) openRef.current?.focus();
  }, [asking]);
  if (changes.length === 0) return <p className="hint">{upToDate}</p>;
  if (!asking) return <button ref={openRef} type="button" className="button" disabled={disabled} onClick={() => setAsking(true)}>Restore defaults</button>;
  const cancel = () => {
    returnFocus.current = true;
    setAsking(false);
  };
  return (
    <div role="group" aria-labelledby={titleId} className="restore-confirm">
      <p id={titleId} className="restore-title">Restore defaults?</p>
      <ul className="plain-list">
        {changes.map((c) => <li key={c.label}>{`${c.label}: ${c.from} → ${c.to}`}</li>)}
      </ul>
      <div className="actions">
        <button ref={confirmRef} type="button" className="button-primary" disabled={disabled} onClick={() => { returnFocus.current = false; setAsking(false); void onRestore(); }}>Restore defaults</button>
        <button type="button" className="button" onClick={cancel}>Cancel</button>
      </div>
    </div>
  );
}
