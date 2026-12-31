/** Pure helpers for scripts/coding-verify.ts (034 US5, D-534), kept separate so they are unit-tested. */
import { type Language, LANGUAGES } from '@interview-prep/shared';

export interface VerifyOptions {
  /** Problem ids to check; empty means every built-in problem with tests. */
  only: string[];
  languages: Language[];
  /** Container runs at a time. */
  concurrency: number;
}

/** One problem's result: the Python reference over every test, and each starter over the examples. */
export interface ProblemVerdict {
  id: string;
  /** null when Python is not among the languages checked. */
  reference: { passed: number; total: number; problem: string | null } | null;
  /** Language → null when the starter ran every example to a result, else what went wrong. */
  starters: Partial<Record<Language, string | null>>;
}

const MAX_CONCURRENCY = 24;

const list = (value: string) => value.split(',').map((s) => s.trim()).filter(Boolean);

function language(name: string): Language {
  if ((LANGUAGES as readonly string[]).includes(name)) return name as Language;
  throw new Error(`Unknown language "${name}". Use one of: ${LANGUAGES.join(', ')}.`);
}

/** Reads `--only a,b`, `--languages go,ruby` and `--concurrency n` (also as `--name=value`). */
export function parseVerifyArgs(argv: readonly string[]): VerifyOptions {
  const options: VerifyOptions = { only: [], languages: [...LANGUAGES], concurrency: 6 };
  for (let i = 0; i < argv.length; i += 1) {
    const [flag, inline] = argv[i]!.split(/=(.*)/s, 2) as [string, string | undefined];
    if (!['--only', '--languages', '--concurrency'].includes(flag)) throw new Error(`Unknown option "${flag}". Use --only, --languages or --concurrency.`);
    const value = inline ?? argv[++i];
    if (value === undefined || value === '') throw new Error(`${flag} needs a value.`);
    if (flag === '--only') options.only = list(value);
    else if (flag === '--languages') options.languages = list(value).map(language);
    else {
      const n = Number(value);
      if (!Number.isInteger(n) || n < 1 || n > MAX_CONCURRENCY) throw new Error(`--concurrency must be a whole number from 1 to ${MAX_CONCURRENCY}.`);
      options.concurrency = n;
    }
  }
  return options;
}

const failed = (v: ProblemVerdict) => (v.reference !== null && v.reference.problem !== null) || Object.values(v.starters).some((s) => s !== null);

/** `PASS  id  reference 8/8 · starters 7/7`, plus one indented line per problem found. */
export function verdictLine(v: ProblemVerdict): string {
  const starters = Object.entries(v.starters) as [Language, string | null][];
  const ok = starters.filter(([, s]) => s === null).length;
  const parts = [...(v.reference ? [`reference ${v.reference.passed}/${v.reference.total}`] : []), `starters ${ok}/${starters.length}`];
  const details = [...(v.reference?.problem ? [`reference: ${v.reference.problem}`] : []), ...starters.filter(([, s]) => s !== null).map(([l, s]) => `${l} starter: ${s}`)];
  return [`${failed(v) ? 'FAIL' : 'PASS'}  ${v.id}  ${parts.join(' · ')}`, ...details.map((d) => `      ${d}`)].join('\n');
}

export function summaryLine(verdicts: readonly ProblemVerdict[], ms: number): string {
  const bad = verdicts.filter(failed).length;
  return `${verdicts.length - bad} of ${verdicts.length} problems passed (${bad} failed) in ${(ms / 1000).toFixed(1)} s.`;
}

/** 0 only when at least one problem was checked and none failed. */
export function exitCode(verdicts: readonly ProblemVerdict[]): number {
  return verdicts.length > 0 && !verdicts.some(failed) ? 0 : 1;
}

/** Maps items through fn with at most `limit` calls in flight; results keep the input order. */
export async function runPool<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]!);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
