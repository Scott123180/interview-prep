import { type Effort, EFFORTS, type GeminiModel } from '@interview-prep/shared';

const ENTRY = new RegExp(`^(.+)-(${EFFORTS.join('|')})$`);

/** `agy models` rows (`<id>\t<label>`) grouped by family; the effort is the id's suffix (research R7). */
export function parseModelList(lines: string[]): GeminiModel[] {
  const families = new Map<string, GeminiModel>();
  for (const line of lines) {
    const [id, label] = line.trim().split('\t');
    const match = label === undefined ? null : ENTRY.exec(id!);
    if (!match) continue;
    const family = families.get(match[1]!) ?? { id: match[1]!, label: label!.replace(/\s*\([^)]*\)\s*$/, ''), efforts: [] };
    family.efforts.push(match[2] as Effort);
    families.set(family.id, family);
  }
  return [...families.values()].map((f) => ({ ...f, efforts: EFFORTS.filter((e) => f.efforts.includes(e)) }));
}

/** `agy usage` rows (`<models>\t<limit>\t<percent>\t<reset>`): any row means signed in; a 0% row is a used-up limit. */
export function parseUsage(lines: string[]): { signedIn: boolean; limitedUntil: string | null } {
  const rows = lines.map((line) => line.trim().split('\t')).filter((cells) => cells.length >= 3);
  const used = rows.find((cells) => cells[2]?.trim() === '0%');
  return { signedIn: rows.length > 0, limitedUntil: used ? (used[3]?.trim() ?? '') : null };
}
