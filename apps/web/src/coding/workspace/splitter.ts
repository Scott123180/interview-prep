/** The two resizable splits of the workspace (wireframe `live-coding` note 9, FR-004; `live-system-design` note 7, 037). */
export interface Split {
  min: number;
  max: number;
  initial: number;
}

export const SPLITS = {
  /** The problem pane's share of the width. */
  problem: { min: 25, max: 60, initial: 38 },
  /** The console's share of the right side's height. */
  console: { min: 15, max: 70, initial: 30 },
} as const satisfies Record<string, Split>;

export type Sizes = { problem: number; console: number };
export type WorkspaceKind = 'round' | 'solo' | 'design';

const STEP = 5;

export function clampSplit(split: Split, value: number): number {
  if (!Number.isFinite(value)) return split.initial;
  return Math.min(split.max, Math.max(split.min, value));
}

const KEYS: Record<string, (split: Split, value: number) => number> = {
  ArrowRight: (_s, v) => v + STEP,
  ArrowUp: (_s, v) => v + STEP,
  ArrowLeft: (_s, v) => v - STEP,
  ArrowDown: (_s, v) => v - STEP,
  Home: (s) => s.min,
  End: (s) => s.max,
};

/** The new size for a key on the separator; undefined for other keys. */
export function keyStep(split: Split, value: number, key: string): number | undefined {
  const step = KEYS[key];
  return step ? clampSplit(split, step(split, value)) : undefined;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const keyOf = (kind: WorkspaceKind) => `interview-prep.workspace.${kind}`;
const INITIAL: Sizes = { problem: SPLITS.problem.initial, console: SPLITS.console.initial };

/** The sizes kept for the next round (or solo attempt), clamped; the start sizes otherwise. */
export function readSizes(storage: Store | undefined, kind: WorkspaceKind): Sizes {
  try {
    const raw = JSON.parse(storage?.getItem(keyOf(kind)) ?? 'null') as Partial<Record<keyof Sizes, unknown>> | null;
    if (!raw) return INITIAL;
    return { problem: clampSplit(SPLITS.problem, Number(raw.problem)), console: clampSplit(SPLITS.console, typeof raw.console === 'number' ? raw.console : Number.NaN) };
  } catch {
    return INITIAL;
  }
}

export function writeSizes(storage: Store | undefined, kind: WorkspaceKind, sizes: Sizes): void {
  try {
    storage?.setItem(keyOf(kind), JSON.stringify(sizes));
  } catch {
    // Storage full or blocked: the sizes only last for this page.
  }
}
