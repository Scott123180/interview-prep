// The workspace (036): one window, resizable panes, console, shortcuts. Used by the coding round, solo practice and the system design round (037).
export { fitHeader, type HeaderFit, useHeaderFit } from './headerFit.ts';
export { Console, type ConsoleTab } from './Console.tsx';
export { type Shortcut } from './ShortcutsDialog.tsx';
export { SPLITS, type WorkspaceKind } from './splitter.ts';
export { useWorkspaceSizes } from './useWorkspaceSizes.ts';
export { Workspace, type WorkspaceArea, type WorkspaceProps } from './Workspace.tsx';
