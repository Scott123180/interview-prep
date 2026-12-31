import { z } from 'zod';
import { LanguageSchema, LANGUAGES } from './codingLanguages.ts';
import { checkValue, languageSignature, parseSignature, type Signature, signatureText, starterCode } from './codingTypes.ts';
import { type PhaseDef, phaseAfter, phaseViewSchema, type RoundPhaseChange, roundPhases } from './phases.ts';
import type { SessionLength } from './practiceApi.ts';

/** Coding rounds (specs/021-coding-round/data-model.md). File keys snake_case, API camelCase. */

export const CODING_TYPE = 'coding';
export const isCodingType = (type: string) => type === CODING_TYPE;

export * from './codingLanguages.ts';
export * from './codingTypes.ts';
export * from './codingCompare.ts';

export const MAX_CODE_LENGTH = 100_000;
/** Display limits (data-model.md RunTestResult, RunResult, RunRecord). */
export const VALUE_DISPLAY_MAX = 500;
export const TEST_STDOUT_MAX = 4096;
export const RUN_OUTPUT_MAX = 8192;
export const RECORD_STDOUT_MAX = 1000;

const Text = z.string().trim().min(1);

/** One test: the function's arguments and the value it must return. */
export const CodingTestSchema = z
  .object({ name: Text.optional(), args: z.array(z.unknown()), expected: z.unknown() })
  .refine((t) => t.expected !== undefined, { message: 'Give the expected value (use null for none).', path: ['expected'] });
export type CodingTest = z.infer<typeof CodingTestSchema>;

const LanguageBlockSchema = z.object({ signature: Text, starter: z.string().refine((s) => s.trim() !== '', 'Write the starter code.') });
export type LanguageBlock = z.infer<typeof LanguageBlockSchema>;
/** The languages a problem offers, each with its signature and starter (all seven for a neutral signature). */
export const LanguageBlocksSchema = z.partialRecord(LanguageSchema, LanguageBlockSchema);
export type LanguageBlocks = z.infer<typeof LanguageBlocksSchema>;
export const COMPARE_MODES = ['exact', 'unordered'] as const;
export const DEFAULT_TODO = 'Write your solution here.';

const Starter = z.string().refine((s) => s.trim() !== '', 'Write the starter code.');

/**
 * A question's `coding:` block (data-model.md CodingProblem): either the neutral form (`signature`,
 * optional `todo` and `starters`, 033) or the 021 form (`function` and hand-written `languages`).
 */
const CodingProblemInputSchema = z.object({
  signature: z.string().optional(),
  todo: Text.optional(),
  starters: z.partialRecord(LanguageSchema, Starter).optional(),
  function: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/, 'Use a function name like merge_meetings.').optional(),
  languages: LanguageBlocksSchema.refine((l) => Object.keys(l).length > 0, 'Give at least one language with a signature and starter.').optional(),
  examples: z.array(CodingTestSchema).min(1, 'Give at least one example.').max(10, 'Use at most 10 examples.'),
  hidden: z.array(CodingTestSchema).min(1, 'Give at least one hidden test.').max(30, 'Use at most 30 hidden tests.'),
  constraints: z.array(Text).default([]),
  hints: z.array(Text).min(3, 'Give 3 or 4 hints, from a nudge to pseudocode.').max(4, 'Give 3 or 4 hints, from a nudge to pseudocode.'),
  complexity: z.object({ time: Text, space: Text }).optional(),
  compare: z.enum(COMPARE_MODES).default('exact'),
});
type CodingProblemInput = z.infer<typeof CodingProblemInputSchema>;

/** Each test's arguments and expected value against the signature's types. */
function checkTests(signature: Signature, input: CodingProblemInput, ctx: z.RefinementCtx): void {
  for (const key of ['examples', 'hidden'] as const) {
    input[key].forEach((test, i) => {
      if (test.args.length !== signature.params.length) {
        ctx.addIssue({ code: 'custom', path: [key, i, 'args'], message: `Give ${signature.params.length} argument(s): ${signature.params.map((p) => p.name).join(', ')}.` });
        return;
      }
      signature.params.forEach((p, j) => {
        const problem = checkValue(test.args[j], p.type, p.name);
        if (problem) ctx.addIssue({ code: 'custom', path: [key, i, 'args', j], message: problem });
      });
      const problem = checkValue(test.expected, signature.returns);
      if (problem) ctx.addIssue({ code: 'custom', path: [key, i, 'expected'], message: `The expected value: ${problem}` });
    });
  }
}

function checkForm(input: CodingProblemInput, ctx: z.RefinementCtx): void {
  if (input.signature === undefined) {
    if (input.function === undefined) ctx.addIssue({ code: 'custom', path: ['signature'], message: 'Give the signature, as in minRooms(meetings: int[][]) -> int.' });
    else if (input.languages === undefined) ctx.addIssue({ code: 'custom', path: ['languages'], message: 'Give the signature, or languages with a signature and starter each.' });
    return;
  }
  if (input.function !== undefined) ctx.addIssue({ code: 'custom', path: ['function'], message: 'The signature names the function: leave function out.' });
  if (input.languages !== undefined) ctx.addIssue({ code: 'custom', path: ['languages'], message: 'With a signature, give hand-written starters under starters: instead.' });
  const parsed = parseSignature(input.signature);
  if (!parsed.ok) return void ctx.addIssue({ code: 'custom', path: ['signature'], message: parsed.error });
  checkTests(parsed.signature, input, ctx);
}

/** Every language's signature and starter from the neutral signature; hand-written starters win. */
export function languageBlocks(signature: Signature, todo: string, starters: Partial<Record<string, string>> = {}): LanguageBlocks {
  return Object.fromEntries(LANGUAGES.map((l) => [l, { signature: languageSignature(l, signature), starter: starters[l] ?? starterCode(l, signature, todo) }]));
}

export const CodingProblemSchema = CodingProblemInputSchema.superRefine(checkForm).transform(({ signature: text, todo, starters, function: fn, languages, ...rest }) => {
  if (text === undefined) return { ...rest, function: fn!, signature: null as Signature | null, languages: languages! };
  const signature = (parseSignature(text) as { ok: true; signature: Signature }).signature;
  return { ...rest, function: signature.name, signature: signature as Signature | null, languages: languageBlocks(signature, todo ?? DEFAULT_TODO, starters) };
});
export type CodingProblem = z.infer<typeof CodingProblemSchema>;

/** What the question API shows of a problem: no hidden tests, hints or reference complexity. */
export const CodingProblemSummarySchema = z.object({
  function: z.string(),
  /** The neutral signature line (033), or null for a problem in the 021 form. */
  signature: z.string().nullable().default(null),
  languages: LanguageBlocksSchema,
  examples: z.array(z.object({ name: z.string().optional(), args: z.array(z.unknown()), expected: z.unknown() })),
  constraints: z.array(z.string()),
  hintCount: z.number().int().min(0),
  hiddenCount: z.number().int().min(0),
});
export type CodingProblemSummary = z.infer<typeof CodingProblemSummarySchema>;

export function summarizeProblem(p: CodingProblem): CodingProblemSummary {
  return { function: p.function, signature: p.signature ? signatureText(p.signature) : null, languages: p.languages, examples: p.examples, constraints: p.constraints, hintCount: p.hints.length, hiddenCount: p.hidden.length };
}

/** A value as compact JSON, cut to `max` characters. */
/** JSON with a space after commas and colons, as Python's json.dumps writes it, so both languages read alike. */
export function spacedJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(spacedJson).join(', ')}]`;
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    return `{${Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${spacedJson(v)}`).join(', ')}}`;
  }
  return JSON.stringify(value) ?? 'undefined';
}

export function displayValue(value: unknown, max = VALUE_DISPLAY_MAX): string {
  let text: string;
  try {
    text = spacedJson(value);
  } catch {
    text = String(value);
  }
  return cut(text, max);
}

export const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** The arguments of a call as shown to people: `[1, 3], 4`. */
export const displayArgs = (args: readonly unknown[]) => cut(args.map((a) => displayValue(a)).join(', '), VALUE_DISPLAY_MAX);

// Phases (research R6, D-353).

export const CODING_PHASE_IDS = ['clarify', 'approach', 'code', 'test', 'complexity', 'wrap-up'] as const;
export type CodingPhaseId = (typeof CODING_PHASE_IDS)[number];
export const CodingPhaseIdSchema = z.enum(CODING_PHASE_IDS);
export const CODING_PHASES: readonly PhaseDef<CodingPhaseId>[] = [
  { id: 'clarify', name: 'Clarify', minutes: 5 },
  { id: 'approach', name: 'Approach', minutes: 5 },
  { id: 'code', name: 'Code', minutes: 20 },
  { id: 'test', name: 'Test', minutes: 7 },
  { id: 'complexity', name: 'Complexity', minutes: 3 },
  { id: 'wrap-up', name: 'Wrap-up', minutes: 5 },
];
export const BASE_CODING_MINUTES = 45;
export const FIRST_CODING_PHASE: CodingPhaseId = 'clarify';
export const codingPhaseName = (id: CodingPhaseId) => CODING_PHASES.find((p) => p.id === id)!.name;
export const nextCodingPhase = (id: CodingPhaseId) => phaseAfter(CODING_PHASES, id);
export const codingPhases = (timeline: readonly RoundPhaseChange<CodingPhaseId>[], elapsedMs: number, length: SessionLength) =>
  roundPhases(CODING_PHASES, BASE_CODING_MINUTES, timeline, elapsedMs, length);
export const CodingPhaseViewSchema = phaseViewSchema(CodingPhaseIdSchema);

// Runs (data-model.md RunTestResult, RunResult).

export const RUN_MODES = ['run', 'submit'] as const;
export const RunModeSchema = z.enum(RUN_MODES);
export type RunMode = z.infer<typeof RunModeSchema>;
export const RUN_STATUSES = ['completed', 'timeout', 'output_limit', 'memory', 'load_error', 'crashed', 'runtime_missing'] as const;
export const RunStatusSchema = z.enum(RUN_STATUSES);
export type RunStatus = z.infer<typeof RunStatusSchema>;

export const RunTestResultSchema = z.object({
  name: z.string(),
  input: z.string(),
  expected: z.string(),
  actual: z.string().nullable(),
  passed: z.boolean(),
  stdout: z.string(),
  error: z.string().nullable(),
  ms: z.number().min(0),
});
export type RunTestResult = z.infer<typeof RunTestResultSchema>;

const Count = z.number().int().min(0);
export const RunResultSchema = z.object({
  mode: RunModeSchema,
  language: LanguageSchema,
  status: RunStatusSchema,
  message: z.string().nullable(),
  tests: z.array(RunTestResultSchema),
  passed: Count,
  total: Count,
  hidden: z.object({ passed: Count, total: Count }).nullable(),
  output: z.string(),
  durationMs: Count,
  atMs: Count,
  auto: z.boolean(),
});
export type RunResult = z.infer<typeof RunResultSchema>;

/** A run in `session.md` front matter: snake_case, values and output cut short (data-model.md RunRecord). */
export const RunRecordSchema = z.object({
  mode: RunModeSchema,
  language: LanguageSchema,
  status: RunStatusSchema,
  message: z.string().nullable().default(null),
  passed: Count,
  total: Count,
  hidden_passed: Count.optional(),
  hidden_total: Count.optional(),
  output: z.string().default(''),
  duration_ms: Count,
  at_ms: Count,
  auto: z.boolean().default(false),
  tests: z.array(RunTestResultSchema.extend({ stdout: z.string().default(''), error: z.string().nullable().default(null), actual: z.string().nullable().default(null) })).default([]),
});
export type RunRecord = z.infer<typeof RunRecordSchema>;

export function toRunRecord(r: RunResult): RunRecord {
  return {
    mode: r.mode,
    language: r.language,
    status: r.status,
    message: r.message,
    passed: r.passed,
    total: r.total,
    ...(r.hidden ? { hidden_passed: r.hidden.passed, hidden_total: r.hidden.total } : {}),
    output: cut(r.output, RECORD_STDOUT_MAX),
    duration_ms: r.durationMs,
    at_ms: r.atMs,
    auto: r.auto,
    tests: r.tests.map((t) => ({ ...t, input: cut(t.input, VALUE_DISPLAY_MAX), expected: cut(t.expected, VALUE_DISPLAY_MAX), actual: t.actual === null ? null : cut(t.actual, VALUE_DISPLAY_MAX), stdout: cut(t.stdout, RECORD_STDOUT_MAX) })),
  };
}

export function fromRunRecord(r: RunRecord): RunResult {
  const hidden = r.hidden_total === undefined ? null : { passed: r.hidden_passed ?? 0, total: r.hidden_total };
  return { mode: r.mode, language: r.language, status: r.status, message: r.message, tests: r.tests, passed: r.passed, total: r.total, hidden, output: r.output, durationMs: r.duration_ms, atMs: r.at_ms, auto: r.auto };
}

// Hints and the session's coding state (data-model.md CodingFrontMatter, CodingView).

export const HINT_SOURCES = ['prepared', 'tailored'] as const;
export const HintUseSchema = z.object({ rung: z.number().int().min(1), atMs: Count, text: Text, source: z.enum(HINT_SOURCES) });
export type HintUse = z.infer<typeof HintUseSchema>;

export const CodingFrontMatterSchema = z.object({
  language: LanguageSchema,
  phase: CodingPhaseIdSchema,
  timeline: z.array(z.object({ phase: CodingPhaseIdSchema, at_ms: Count })).min(1),
  hints: z.array(z.object({ rung: z.number().int().min(1), at_ms: Count, text: Text, source: z.enum(HINT_SOURCES) })).default([]),
  nudges: z.array(Count).default([]),
  runs: Count.default(0),
  last_run: RunRecordSchema.optional(),
  final: RunRecordSchema.optional(),
});
export type CodingFrontMatter = z.infer<typeof CodingFrontMatterSchema>;

export const CodingProblemViewSchema = z.object({
  id: z.string(),
  title: z.string(),
  difficulty: z.string().optional(),
  statement: z.string(),
  function: z.string(),
  signature: z.string().nullable().default(null),
  languages: LanguageBlocksSchema,
  examples: z.array(z.object({ name: z.string(), input: z.string(), expected: z.string() })),
  constraints: z.array(z.string()),
  hintCount: Count,
});
export type CodingProblemView = z.infer<typeof CodingProblemViewSchema>;

/** The problem as the live screen shows it; works from the full problem or the question API's summary. */
export function problemView(q: { id: string; title: string; text: string; difficulty?: string | undefined }, p: Pick<CodingProblemSummary, 'function' | 'signature' | 'languages' | 'examples' | 'constraints' | 'hintCount'>): CodingProblemView {
  return {
    id: q.id,
    title: q.title,
    ...(q.difficulty ? { difficulty: q.difficulty } : {}),
    statement: q.text,
    function: p.function,
    signature: p.signature,
    languages: p.languages,
    examples: p.examples.map((t, i) => ({ name: t.name ?? `Example ${i + 1}`, input: displayArgs(t.args), expected: displayValue(t.expected) })),
    constraints: p.constraints,
    hintCount: p.hintCount,
  };
}

export const CodingViewSchema = z.object({
  problem: CodingProblemViewSchema.nullable(),
  language: LanguageSchema,
  code: z.partialRecord(LanguageSchema, z.string()),
  phase: CodingPhaseIdSchema,
  phases: z.array(CodingPhaseViewSchema),
  suggested: CodingPhaseIdSchema.nullable(),
  hints: z.array(HintUseSchema),
  nudges: z.array(Count),
  lastRun: RunResultSchema.nullable(),
  final: RunResultSchema.nullable(),
  running: z.boolean(),
  silenceMs: Count,
});
export type CodingView = z.infer<typeof CodingViewSchema>;

// Requests (contracts/api.md).

const Code = z.string().max(MAX_CODE_LENGTH, `Code is limited to ${MAX_CODE_LENGTH.toLocaleString('en')} characters.`);
export const CodeSaveRequestSchema = z.object({ language: LanguageSchema, code: Code });
export type CodeSaveRequest = z.infer<typeof CodeSaveRequestSchema>;
export const CodeSavedSchema = z.object({ savedAt: z.string() });
export const RunRequestSchema = z.object({ mode: RunModeSchema, language: LanguageSchema, code: Code });
export type RunRequest = z.infer<typeof RunRequestSchema>;

export const RuntimeStatusSchema = z.object({ available: z.boolean(), version: z.string().nullable(), message: z.string().nullable() });
export type RuntimeStatus = z.infer<typeof RuntimeStatusSchema>;

/** The container tool runs use (033, data-model.md ContainerRuntimeView). */
export const CONTAINER_TOOLS = ['podman', 'docker'] as const;
export type ContainerTool = (typeof CONTAINER_TOOLS)[number];
export const CONTAINER_TOOL_NAMES: Readonly<Record<ContainerTool, string>> = { podman: 'Podman', docker: 'Docker' };
export const ContainerRuntimeViewSchema = z.object({
  tool: z.enum(CONTAINER_TOOLS).nullable(),
  version: z.string().nullable(),
  rootless: z.boolean(),
  cpuLimit: z.boolean(),
  ready: z.boolean(),
  message: z.string(),
  /** A command to copy when the tool is missing. */
  command: z.string().nullable(),
});
export type ContainerRuntimeView = z.infer<typeof ContainerRuntimeViewSchema>;

export const IMAGE_STATES = ['ready', 'missing', 'setting_up', 'failed'] as const;
export type ImageState = (typeof IMAGE_STATES)[number];
export const CodingImageViewSchema = z.object({
  id: z.string(),
  label: z.string(),
  languages: z.array(LanguageSchema),
  sizeMb: Count,
  state: z.enum(IMAGE_STATES),
  message: z.string().nullable(),
});
export type CodingImageView = z.infer<typeof CodingImageViewSchema>;

export const CodingSetupViewSchema = z.object({ running: z.boolean(), done: Count, total: Count, current: z.string().nullable(), error: z.string().nullable() });
export type CodingSetupView = z.infer<typeof CodingSetupViewSchema>;

export const RuntimesViewSchema = z.object({
  runtime: ContainerRuntimeViewSchema,
  languages: z.record(LanguageSchema, RuntimeStatusSchema),
  images: z.array(CodingImageViewSchema),
  setup: CodingSetupViewSchema,
});
export type RuntimesView = z.infer<typeof RuntimesViewSchema>;

/** `config/coding.yaml` (data-model.md CodingConfig). */
export const CodingConfigSchema = z.object({
  silence_nudge_seconds: z.number().int().min(15).max(600).default(60),
  timeout_seconds: z.number().min(1).max(60).default(5),
  compile_timeout_seconds: z.number().min(5).max(120).default(20),
  memory_mb: z.number().int().min(32).max(4096).default(256),
  output_kb: z.number().int().min(4).max(4096).default(64),
  processes: z.number().int().min(16).max(1024).default(128),
  cpus: z.number().min(0.25).max(16).default(1),
  scratch_mb: z.number().int().min(16).max(1024).default(128),
  runtime: z.enum(['auto', ...CONTAINER_TOOLS]).default('auto'),
});
export type CodingConfig = z.infer<typeof CodingConfigSchema>;
export const DEFAULT_CODING_CONFIG: CodingConfig = CodingConfigSchema.parse({});

/** The line a run's summary starts with, for screens and prompts. */
export function runSummary(r: RunResult): string {
  const examples = `${r.passed} of ${r.total} ${r.mode === 'submit' ? 'visible tests' : 'examples'} passed`;
  const hidden = r.hidden ? ` · hidden tests: ${r.hidden.passed} of ${r.hidden.total} passed` : '';
  return r.status === 'completed' ? `${examples}${hidden}` : `${r.message ?? r.status} · ${examples}${hidden}`;
}
