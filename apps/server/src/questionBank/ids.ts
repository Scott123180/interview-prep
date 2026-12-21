import { slugify } from '../content/index.ts';

const MAX_ID = 60;

/** An id made from a name, cut at a word boundary to at most 60 characters ('' when nothing usable is left). */
export function baseId(name: string): string {
  const id = slugify(name);
  if (id.length <= MAX_ID) return id;
  const cut = id.slice(0, MAX_ID + 1);
  const lastHyphen = cut.lastIndexOf('-');
  return lastHyphen > 0 ? cut.slice(0, lastHyphen) : id.slice(0, MAX_ID);
}

/** `base`, else `base-2`, `base-3`, … : the first candidate `isTaken` rejects (research R4). */
export async function firstFree(base: string, isTaken: (candidate: string) => boolean | Promise<boolean>): Promise<string> {
  let candidate = base;
  for (let n = 2; await isTaken(candidate); n++) candidate = `${base}-${n}`;
  return candidate;
}
