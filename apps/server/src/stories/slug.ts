import { slugify } from '../content/index.ts';

const MAX = 60;
/** Names the web app's routes use under /story-bank, so a story there could not be opened. */
const RESERVED = new Set(['new', 'draft', 'fit']);

function base(title: string): string {
  const slug = slugify(title.normalize('NFD').replace(/\p{M}/gu, ''));
  if (slug.length <= MAX) return slug || 'story';
  const cut = slug.slice(0, MAX);
  return cut.slice(0, cut.lastIndexOf('-') > 0 ? cut.lastIndexOf('-') : MAX).replace(/-+$/, '');
}

/** The file name of a new story: its title, numbered while taken or reserved (contracts/files.md). */
export function storySlug(title: string, taken: (slug: string) => boolean): string {
  const slug = base(title);
  if (!taken(slug) && !RESERVED.has(slug)) return slug;
  let n = 2;
  while (taken(`${slug}-${n}`)) n += 1;
  return `${slug}-${n}`;
}
