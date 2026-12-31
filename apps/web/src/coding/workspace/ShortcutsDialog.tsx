import { useEffect, useRef } from 'react';

export interface Shortcut {
  keys: string;
  what: string;
}

/** The workspace's keyboard shortcuts (wireframe note 10: "? lists the shortcuts"). */
export function ShortcutsDialog({ shortcuts, onClose }: { shortcuts: readonly Shortcut[]; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      before?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="ws-dialog-backdrop">
      <div role="dialog" aria-modal="true" aria-labelledby="shortcuts-title" className="card ws-dialog">
        <h2 id="shortcuts-title">Keyboard shortcuts</h2>
        <dl className="ws-shortcuts">
          {shortcuts.map((s) => (
            <div key={s.keys}><dt><kbd>{s.keys}</kbd></dt><dd>{s.what}</dd></div>
          ))}
        </dl>
        <div className="actions"><button ref={close} type="button" className="button" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}
