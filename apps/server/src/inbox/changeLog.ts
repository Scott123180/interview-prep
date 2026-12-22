import { appendFile, readFile } from 'node:fs/promises';
import { type FileIssue, IsoSchema, SuggestionKindSchema } from '@interview-prep/shared';
import { z } from 'zod';

/** The inbox change log in the library (D-132, contracts/files.md). */
export const CHANGES_FILE = 'changes.jsonl';

const ApplyLineSchema = z.object({
  id: z.string().min(1),
  at: IsoSchema,
  item: z.string().min(1),
  suggestion: z.string().min(1),
  /** Empty for a story candidate, which changes no role (019). */
  role: z.string().default(''),
  /** The draft story a story candidate wrote (019). */
  story: z.string().min(1).optional(),
  type: SuggestionKindSchema,
  summary: z.string(),
  before: z.unknown(),
  after: z.unknown(),
});
export type ApplyLine = z.infer<typeof ApplyLineSchema>;
const UndoLineSchema = z.object({ id: z.string().min(1), at: IsoSchema, undo: z.string().min(1) });
export type UndoLine = z.infer<typeof UndoLineSchema>;

export interface ChangeLog {
  applies: ApplyLine[];
  /** Change id → when it was undone. */
  undone: Map<string, string>;
  issues: FileIssue[];
  nextId: string;
}

const numberOf = (id: string) => Number(/^c(\d+)$/.exec(id)?.[1] ?? 0);

function parseLine(line: string): ApplyLine | UndoLine | undefined {
  try {
    const json: unknown = JSON.parse(line);
    const undo = UndoLineSchema.safeParse(json);
    if (undo.success) return undo.data;
    const apply = ApplyLineSchema.safeParse(json);
    return apply.success ? apply.data : undefined;
  } catch {
    return undefined;
  }
}

/** Every line of the log; blank lines are ignored and bad ones reported as `line <n>`. */
export function readChangeLog(text: string, file: string): ChangeLog {
  const log: ChangeLog = { applies: [], undone: new Map(), issues: [], nextId: 'c1' };
  let last = 0;
  text.split('\n').forEach((raw, index) => {
    if (raw.trim() === '') return;
    const line = parseLine(raw);
    if (!line) return log.issues.push({ file, field: `line ${index + 1}`, message: 'Not a change: expected an apply or an undo line.' });
    last = Math.max(last, numberOf(line.id));
    if ('undo' in line) log.undone.set(line.undo, line.at);
    else log.applies.push(line);
  });
  log.nextId = `c${last + 1}`;
  return log;
}

/** Append one line, starting it on a new line when a hand edit left none. */
export async function appendChangeLine(file: string, line: ApplyLine | UndoLine): Promise<void> {
  const existing = await readFile(file, 'utf8').catch(() => '');
  const lead = existing === '' || existing.endsWith('\n') ? '' : '\n';
  await appendFile(file, `${lead}${JSON.stringify(line)}\n`, 'utf8');
}
