import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AI_JOBS } from '@interview-prep/shared';
import { z } from 'zod';
import { parseFrontMatter } from '../content/index.ts';

/** Prompts are files (constitution IV): `prompts/<folder>/<name>.md`, id `<folder>/<name>`. */
export const PROMPTS_DIR = fileURLToPath(new URL('../../../../prompts/', import.meta.url));

const ID_PATTERN = /^[a-z0-9-]+(\/[a-z0-9-]+)*$/;
const PLACEHOLDER = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;

const FrontMatterSchema = z.object({
  job: z.enum([...AI_JOBS, 'system'], { error: `Use one of ${[...AI_JOBS, 'system'].join(', ')}.` }),
  description: z.string().trim().min(1, 'Describe what the prompt is for.'),
  variables: z.array(z.string().regex(/^[a-z][a-zA-Z0-9_]*$/, 'Variable names are letters, digits and underscores.')).default([]),
});

export interface PromptFile {
  id: string;
  job: z.infer<typeof FrontMatterSchema>['job'];
  description: string;
  variables: string[];
  body: string;
}

/** A prompt file problem, naming the file and the field (constitution IV). */
export class PromptError extends Error {
  readonly file: string;
  readonly field: string;

  constructor(file: string, field: string, message: string) {
    super(`${file}: ${field}: ${message}`);
    this.file = file;
    this.field = field;
  }
}

function placeholders(body: string): string[] {
  return [...new Set([...body.matchAll(PLACEHOLDER)].map((m) => m[1]!))];
}

function parsePrompt(id: string, file: string, text: string): PromptFile {
  const parsed = parseFrontMatter(text);
  if (!parsed.ok) throw new PromptError(file, '(file)', parsed.message);
  const front = FrontMatterSchema.safeParse(parsed.data);
  if (!front.success) {
    const issue = front.error.issues[0]!;
    throw new PromptError(file, String(issue.path[0] ?? '(file)'), issue.message);
  }
  const undeclared = placeholders(parsed.body).filter((name) => !front.data.variables.includes(name));
  if (undeclared.length > 0) throw new PromptError(file, 'body', `Uses "${undeclared[0]}", which is not in variables.`);
  return { id, ...front.data, body: parsed.body };
}

export interface PromptLoader {
  load(id: string): Promise<PromptFile>;
  render(id: string, variables?: Record<string, string>): Promise<string>;
}

/** Reads prompt files on each call (they are small), so edits apply without a restart. */
export function createPromptLoader(dir = PROMPTS_DIR): PromptLoader {
  async function load(id: string): Promise<PromptFile> {
    const file = join(dir, `${id}.md`);
    if (!ID_PATTERN.test(id)) throw new PromptError(file, 'id', 'Prompt ids are folder/name in lowercase letters, digits and hyphens.');
    const text = await readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => {
      throw error.code === 'ENOENT' ? new PromptError(file, '(file)', 'The prompt file does not exist.') : error;
    });
    return parsePrompt(id, file, text);
  }
  async function render(id: string, variables: Record<string, string> = {}): Promise<string> {
    const prompt = await load(id);
    const file = join(dir, `${id}.md`);
    const missing = prompt.variables.find((name) => variables[name] === undefined);
    if (missing) throw new PromptError(file, 'variables', `No value given for "${missing}".`);
    const extra = Object.keys(variables).find((name) => !prompt.variables.includes(name));
    if (extra) throw new PromptError(file, 'variables', `"${extra}" is not a variable of this prompt.`);
    return prompt.body.replace(PLACEHOLDER, (_, name: string) => variables[name]!);
  }
  return { load, render };
}
