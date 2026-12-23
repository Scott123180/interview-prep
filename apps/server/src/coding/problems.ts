import { readFile } from 'node:fs/promises';
import { type CodingProblem, CodingProblemSchema } from '@interview-prep/shared';
import { parseFrontMatter } from '../content/index.ts';

/** A question's full coding problem, hidden tests and hints included, read from its file when a round starts (D-351). */
export async function readCodingProblem(file: string): Promise<CodingProblem | undefined> {
  const text = await readFile(file, 'utf8').catch(() => undefined);
  if (text === undefined) return undefined;
  const parsed = parseFrontMatter(text);
  if (!parsed.ok || parsed.data.coding === undefined) return undefined;
  const problem = CodingProblemSchema.safeParse(parsed.data.coding);
  return problem.success ? problem.data : undefined;
}
