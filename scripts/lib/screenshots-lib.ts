/** Pure helpers for scripts/screenshots.mjs and the screenshot spec. */

const MILESTONE = /^M\d+$/;

/** The milestone comes from the first argument or MILESTONE, and must look like M1, M2, ... */
export function parseMilestone(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): string {
  const value = argv[0] ?? env.MILESTONE;
  if (!value) throw new Error('Name the milestone: npm run screenshots -- M1 (or MILESTONE=M1).');
  if (!MILESTONE.test(value)) throw new Error(`Milestone must be M<number>, for example M1; got "${value}".`);
  return value;
}

export function screenshotFileName(index: number, id: string): string {
  return `${String(index + 1).padStart(2, '0')}-${id}.png`;
}
