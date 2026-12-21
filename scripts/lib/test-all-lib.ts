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
