import { type CSSProperties, type ReactNode, useCallback, useRef, useState } from 'react';
import { type TabItem, Tabs } from '../../ui/Tabs.tsx';
import { type Shortcut, ShortcutsDialog } from './ShortcutsDialog.tsx';
import { SPLITS } from './splitter.ts';
import { Splitter } from './Splitter.tsx';
import { type ShortcutActions, useShortcuts } from './useShortcuts.ts';
import type { useWorkspaceSizes } from './useWorkspaceSizes.ts';

export interface WorkspaceProps {
  /** The whole workspace's name ("Coding round", "Solo coding"). */
  label: string;
  /** The one-row header; `openHelp` opens the shortcuts list. */
  header: (openHelp: () => void) => ReactNode;
  /** The narrow layout's tab bar (below 1024 px wide or 640 px tall). */
  areasLabel: string;
  areas: readonly TabItem[];
  problem: ReactNode;
  /** The interviewer dock under the problem (round only): the turn, and the answer input pinned on every tab. */
  dock?: { talk: ReactNode; input: ReactNode } | undefined;
  code: ReactNode;
  console: ReactNode;
  consoleOpen: boolean;
  sizes: ReturnType<typeof useWorkspaceSizes>;
  shortcuts: readonly Shortcut[];
  actions: Omit<ShortcutActions, 'help'>;
}

/** One window, no page scroll: problem and code side by side, each pane scrolling inside (wireframe `live-coding`, D-426). */
export function Workspace({ label, header, areasLabel, areas, problem, dock, code, console: consoleArea, consoleOpen, sizes, shortcuts, actions }: WorkspaceProps) {
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState(areas.find((a) => a.id === 'code')?.id ?? areas[0]!.id);
  const [help, setHelp] = useState(false);
  const openHelp = useCallback(() => setHelp(true), []);
  const closeHelp = useCallback(() => setHelp(false), []);
  useShortcuts(root, { ...actions, help: openHelp });
  const style = { '--ws-left': `${sizes.sizes.problem}%`, '--ws-console': `${sizes.sizes.console}%` } as CSSProperties;
  return (
    <div ref={root} className="ws" data-area={area} aria-label={label} role="group" style={style}>
      {header(openHelp)}
      <div className="ws-areas"><Tabs label={areasLabel} idPrefix="ws-area" variant="bar" tabs={areas} selected={area} onSelect={setArea} /></div>
      <div ref={body} className="ws-body">
        <div className="ws-pane ws-left">
          <section className="ws-problem" data-ws-pane data-area-of="problem" aria-label="Problem" tabIndex={-1}>{problem}</section>
          {dock && (
            <section className="ws-dock" data-ws-pane aria-label="Interviewer" tabIndex={-1}>
              <div className="ws-dock-talk" data-area-of="talk">{dock.talk}</div>
              <div className="ws-dock-input">{dock.input}</div>
            </section>
          )}
        </div>
        <Splitter label="Resize problem and code" orientation="vertical" split={SPLITS.problem} value={sizes.sizes.problem} onChange={sizes.setProblem} area={body} />
        <div ref={right} className="ws-pane ws-right">
          <section className="ws-code" data-ws-pane data-area-of="code" aria-label="Code" tabIndex={-1}>{code}</section>
          {consoleOpen && <Splitter label="Resize code and test results" orientation="horizontal" split={SPLITS.console} value={sizes.sizes.console} onChange={sizes.setConsole} area={right} />}
          <section className={consoleOpen ? 'ws-console' : 'ws-console ws-console-folded'} data-ws-pane data-area-of="tests" aria-label="Test results" tabIndex={-1}>{consoleArea}</section>
        </div>
      </div>
      {help && <ShortcutsDialog shortcuts={shortcuts} onClose={closeHelp} />}
    </div>
  );
}
