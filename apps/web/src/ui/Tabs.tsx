import { type KeyboardEvent, useRef } from 'react';

export interface TabItem {
  id: string;
  label: string;
  /** A short count after the label ("1 of 3"). */
  badge?: string | undefined;
}

interface TabsProps {
  label: string;
  /** Prefix for tab and panel ids: `<prefix>-tab-<id>`, `<prefix>-panel-<id>`. */
  idPrefix: string;
  tabs: readonly TabItem[];
  selected: string;
  onSelect: (id: string) => void;
  /** `pane`: the underlined tabs of a workspace pane (036). */
  variant?: 'pane' | 'bar';
}

const KEY_STEPS: Record<string, (i: number, n: number) => number> = {
  ArrowRight: (i, n) => (i + 1) % n,
  ArrowLeft: (i, n) => (i - 1 + n) % n,
  Home: () => 0,
  End: (_i, n) => n - 1,
};

/** WAI-ARIA tabs with a roving tab stop; the parent renders the panels (research R9). */
export function Tabs({ label, idPrefix, tabs, selected, onSelect, variant }: TabsProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = KEY_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const next = step(index, tabs.length);
    onSelect(tabs[next]!.id);
    refs.current[next]?.focus();
  }
  return (
    <div role="tablist" aria-label={label} className={variant ? `tabs tabs-${variant}` : 'tabs'}>
      {tabs.map((tab, i) => (
        <button key={tab.id} ref={(el) => void (refs.current[i] = el)} type="button" role="tab" id={`${idPrefix}-tab-${tab.id}`}
          className="tab" aria-selected={tab.id === selected} aria-controls={`${idPrefix}-panel-${tab.id}`}
          tabIndex={tab.id === selected ? 0 : -1} onClick={() => onSelect(tab.id)} onKeyDown={(e) => onKeyDown(e, i)}>
          {tab.label}
          {tab.badge !== undefined && <> <span className="tag tab-badge">{tab.badge}</span></>}
        </button>
      ))}
    </div>
  );
}
