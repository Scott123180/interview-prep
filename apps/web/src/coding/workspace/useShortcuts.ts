import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';

export interface ShortcutActions {
  run?: (() => void) | undefined;
  submit?: (() => void) | undefined;
  help: () => void;
}

const EDITABLE = 'input, textarea, select, [contenteditable="true"]';

/** The panes F6 visits, in order; hidden ones (narrow layout) are skipped. */
function panes(root: HTMLElement): HTMLElement[] {
  // checkVisibility is missing in the test DOM, where every pane counts.
  return [...root.querySelectorAll<HTMLElement>('[data-ws-pane]')].filter((p) => p.checkVisibility?.() ?? true);
}

/** Focus the next (or previous) pane: the editor itself for the code pane (wireframe note 10). */
function cycle(root: HTMLElement, back: boolean): void {
  const list = panes(root);
  if (list.length === 0) return;
  const at = list.findIndex((p) => p.contains(document.activeElement));
  const n = list.length;
  const next = at < 0 ? list[back ? n - 1 : 0]! : list[(at + (back ? n - 1 : 1)) % n]!;
  (next.querySelector<HTMLElement>('.cm-content') ?? next).focus();
}

/** Ctrl+Enter runs, Ctrl+Shift+Enter submits (also inside the editor), F6 moves between panes, ? lists the keys. */
export function useShortcuts(root: RefObject<HTMLElement | null>, actions: ShortcutActions): void {
  const latest = useRef(actions);
  useLayoutEffect(() => {
    latest.current = actions;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const el = root.current;
      if (!el) return;
      const mod = event.ctrlKey || event.metaKey;
      // Ctrl+Enter in a text field outside the code pane (the typed answer, the coach's message) is that field's own send key.
      const inField = event.target instanceof Element && event.target.closest('input, textarea') !== null && event.target.closest('[data-area-of="code"]') === null;
      if (mod && event.key === 'Enter' && !inField) {
        const act = event.shiftKey ? latest.current.submit : latest.current.run;
        if (!act) return;
        event.preventDefault();
        event.stopPropagation();
        act();
      } else if (event.key === 'F6') {
        event.preventDefault();
        cycle(el, event.shiftKey);
      } else if (event.key === '?' && !mod && !(event.target instanceof Element && event.target.closest(EDITABLE))) {
        event.preventDefault();
        // The drawing canvas opens its own help on ? (037): only this list opens.
        event.stopPropagation();
        latest.current.help();
      }
    };
    // Capture: the editor binds Mod-Enter itself.
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [root]);
}
