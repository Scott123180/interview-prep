import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { stringify } from 'yaml';

/** Test-only helpers for building content folders in temp directories. */

/** Write `{ 'relative/path': 'text' }` under `root`, creating folders. */
export async function writeTree(root: string, files: Record<string, string>): Promise<void> {
  await Promise.all(
    Object.entries(files).map(async ([path, text]) => {
      const file = join(root, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, text);
    }),
  );
}

/** A Markdown file with YAML front matter. */
export function markdown(frontMatter: Record<string, unknown>, body: string): string {
  return `---\n${stringify(frontMatter)}---\n${body}\n`;
}

/** A question file with sensible defaults; override any front matter field. */
export function questionMd(frontMatter: Record<string, unknown> = {}, body = 'Tell me about a time you disagreed with your manager.'): string {
  return markdown({ category: 'behavioral', subcategory: 'conflict', ...frontMatter }, body);
}

export const TAXONOMY_YAML = stringify({
  categories: [
    {
      id: 'behavioral',
      name: 'Behavioral',
      subcategories: [
        { id: 'conflict', name: 'Conflict' },
        { id: 'failure', name: 'Failure' },
      ],
    },
    { id: 'coding', name: 'Coding', subcategories: [{ id: 'graphs', name: 'Graphs' }] },
  ],
});

export const SCALE_YAML = stringify({
  tracks: {
    em: { name: 'Engineering manager', levels: [{ id: 'em', name: 'EM', summary: 'One team.' }, { id: 'senior_em', name: 'Senior EM', summary: 'Several teams.' }] },
    ic: { name: 'Individual contributor', levels: [{ id: 'senior', name: 'Senior', summary: 'Owns features.' }, { id: 'staff', name: 'Staff', summary: 'Owns direction.' }] },
  },
});

/** A minimal valid built-in root: taxonomy, scale and the given extra files. */
export async function writeBuiltIn(root: string, files: Record<string, string> = {}): Promise<void> {
  await writeTree(root, { 'taxonomy.yaml': TAXONOMY_YAML, 'scale.yaml': SCALE_YAML, ...files });
}
