/** Pure helpers for scripts/test-all.mjs (kept separate so they are unit-tested). */

/** Constitution II: the full suite must finish in under 5 minutes. */
export const BUDGET_MS = 300_000;

export interface VitestJsonReport {
  numPendingTests: number;
  numTodoTests: number;
  numTotalTests: number;
}

export interface PlaywrightJsonReport {
  stats: { expected: number; skipped: number; unexpected: number; flaky: number };
}

export function countVitestSkipped(report: VitestJsonReport): number {
  return report.numPendingTests + report.numTodoTests;
}

export function countPlaywrightSkipped(report: PlaywrightJsonReport): number {
  return report.stats.skipped;
}

export function formatDuration(ms: number): string {
  return `${(ms / 1000).toFixed(1)} s`;
}

export function budgetVerdict(totalMs: number): { ok: boolean; message: string } {
  const ok = totalMs < BUDGET_MS;
  const message = ok
    ? `Full suite took ${formatDuration(totalMs)} (budget ${formatDuration(BUDGET_MS)}).`
    : `Full suite took ${formatDuration(totalMs)}, over the ${formatDuration(BUDGET_MS)} budget. Speed it up before any more feature work.`;
  return { ok, message };
}

/** Where `uv` is: on PATH, else its default install folders (the speech sidecar's tests need it, 016). */
export function findUvPath(env: Record<string, string | undefined>, home: string, exists: (file: string) => boolean): string | undefined {
  const dirs = [...(env.PATH ?? '').split(':').filter(Boolean), `${home}/.local/bin`, `${home}/.cargo/bin`];
  return dirs.map((dir) => `${dir}/uv`).find(exists);
}

/** Skipped tests in pytest's summary line ("28 passed, 1 skipped in 0.2s"). */
export function countPytestSkipped(output: string): number {
  return Number(/(\d+) skipped/.exec(output)?.[1] ?? 0);
}
