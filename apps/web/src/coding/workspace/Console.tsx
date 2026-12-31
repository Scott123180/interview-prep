import type { ReactNode } from 'react';
import { Tabs } from '../../ui/Tabs.tsx';

export interface ConsoleTab {
  id: string;
  label: string;
  content: ReactNode;
}

interface ConsoleProps {
  idPrefix: string;
  tabs: readonly ConsoleTab[];
  selected: string;
  onSelect: (id: string) => void;
  /** Always shown, also when folded: "Run: 4 of 5 passing" (wireframe note 6). */
  summary: string;
  failed?: boolean;
  open: boolean;
  onToggle: () => void;
}

/** Tests, Output (and Result in solo practice), a summary line and Hide (FR-007). */
export function Console({ idPrefix, tabs, selected, onSelect, summary, failed = false, open, onToggle }: ConsoleProps) {
  const current = tabs.find((t) => t.id === selected) ?? tabs[0]!;
  return (
    <>
      <div className="ws-console-head">
        <Tabs label="Console" idPrefix={idPrefix} variant="pane" tabs={tabs} selected={current.id} onSelect={(id) => { onSelect(id); if (!open) onToggle(); }} />
        <p role="status" className={failed ? 'ws-summary status-error' : 'ws-summary'}>{summary}</p>
        <span className="spacer" />
        <button type="button" className="button-ghost ws-compact" aria-expanded={open} aria-controls={`${idPrefix}-panel-${current.id}`} onClick={onToggle}>{open ? 'Hide' : 'Show'}</button>
      </div>
      <div id={`${idPrefix}-panel-${current.id}`} role="tabpanel" tabIndex={0} aria-labelledby={`${idPrefix}-tab-${current.id}`} className="ws-console-body" hidden={!open}>
        {current.content}
      </div>
    </>
  );
}
