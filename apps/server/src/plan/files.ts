import { appendFile, readFile } from 'node:fs/promises';
import {
  type ChangeLine,
  ChangeLineSchema,
  type FileIssue,
  type IntakeFile,
  IntakeFileSchema,
  type PlanFile,
  planFileProblem,
  PlanFileSchema,
  type ProposalFile,
  ProposalFileSchema,
  type UndoLine,
  UndoLineSchema,
} from '@interview-prep/shared';
import { parseDocument, stringify } from 'yaml';
import type { z } from 'zod';

/** `plans/main/` files (specs/012-prep-plan/contracts/files.md). */
export const INTAKE_FILE = 'intake.yaml';
export const PLAN_FILE = 'plan.yaml';
export const PLAN_CHANGES_FILE = 'changes.jsonl';
/** The rebuild proposal waiting for Apply (014). */
export const PROPOSAL_FILE = 'proposal.yaml';

const WHOLE_FILE = '(file)';
type Read<K extends string, T> = ({ ok: true } & Record<K, T>) | { ok: false; issue: FileIssue };

/** YAML text checked with `schema`; problems name the file and the dotted field (constitution IV). */
function readYaml<S extends z.ZodType>(text: string, file: string, schema: S): { ok: true; value: z.output<S> } | { ok: false; issue: FileIssue } {
  const document = parseDocument(text);
  if (document.errors.length > 0) return { ok: false, issue: { file, field: WHOLE_FILE, message: `Not valid YAML: ${document.errors[0]!.message}` } };
  const data: unknown = document.toJS();
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return { ok: false, issue: { file, field: WHOLE_FILE, message: 'Expected a YAML mapping.' } };
  const parsed = schema.safeParse(data);
  if (parsed.success) return { ok: true, value: parsed.data };
  const issue = parsed.error.issues[0]!;
  return { ok: false, issue: { file, field: issue.path.map(String).join('.') || WHOLE_FILE, message: issue.message } };
}

export function readIntakeText(text: string, file: string): Read<'intake', IntakeFile> {
  const read = readYaml(text, file, IntakeFileSchema);
  return read.ok ? { ok: true, intake: read.value } : read;
}

export function readPlanText(text: string, file: string): Read<'plan', PlanFile> {
  const read = readYaml(text, file, PlanFileSchema);
  if (!read.ok) return read;
  const problem = planFileProblem(read.value);
  return problem ? { ok: false, issue: { file, ...problem } } : { ok: true, plan: read.value };
}

const render = (value: unknown) => stringify(value, { lineWidth: 0 });
export const renderIntakeFile = (intake: IntakeFile): string => render(intake);
export const renderPlanFile = (plan: PlanFile): string => render(plan);
export const renderProposalFile = (proposal: ProposalFile): string => render(proposal);

export function readProposalText(text: string, file: string): Read<'proposal', ProposalFile> {
  const read = readYaml(text, file, ProposalFileSchema);
  return read.ok ? { ok: true, proposal: read.value } : read;
}

export interface PlanLog {
  lines: ChangeLine[];
  /** Change id → when it was undone. */
  undone: Map<string, string>;
  issues: FileIssue[];
  nextId: string;
}

function parseLine(raw: string): ChangeLine | UndoLine | undefined {
  try {
    const json: unknown = JSON.parse(raw);
    const undo = UndoLineSchema.safeParse(json);
    if (undo.success) return undo.data;
    const change = ChangeLineSchema.safeParse(json);
    return change.success ? change.data : undefined;
  } catch {
    return undefined;
  }
}

/** Every line of the log; blank lines are ignored and bad ones reported as `line <n>`. */
export function readPlanLog(text: string, file: string): PlanLog {
  const log: PlanLog = { lines: [], undone: new Map(), issues: [], nextId: 'p1' };
  let last = 0;
  text.split('\n').forEach((raw, index) => {
    if (raw.trim() === '') return;
    const line = parseLine(raw);
    if (!line) return log.issues.push({ file, field: `line ${index + 1}`, message: 'Not a plan change: expected a change or an undo line.' });
    last = Math.max(last, Number(line.id.slice(1)));
    if ('undo' in line) log.undone.set(line.undo, line.at);
    else log.lines.push(line);
  });
  log.nextId = `p${last + 1}`;
  return log;
}

/** Append one line, starting it on a new line when a hand edit left none. */
export async function appendPlanLine(file: string, line: ChangeLine | UndoLine): Promise<void> {
  const existing = await readFile(file, 'utf8').catch(() => '');
  const lead = existing === '' || existing.endsWith('\n') ? '' : '\n';
  await appendFile(file, `${lead}${JSON.stringify(line)}\n`, 'utf8');
}
