import { slugify } from '../content/index.ts';

const MAX = 60;
/** Folder names the web app's routes use (`/roles/new`), so a role there could not be opened. */
const RESERVED = new Set(['new']);

function base(company: string, title: string): string {
  const plain = `${company} ${title}`.normalize('NFD').replace(/\p{M}/gu, '');
  const slug = slugify(plain);
  if (slug.length <= MAX) return slug || 'role';
  const cut = slug.slice(0, MAX);
  return cut.slice(0, cut.lastIndexOf('-') > 0 ? cut.lastIndexOf('-') : MAX).replace(/-+$/, '');
}

/** The folder name of a new role: company and title, numbered while `taken` (D-123). */
export function roleSlug(company: string, title: string, taken: (slug: string) => boolean): string {
  const slug = base(company, title);
  if (!taken(slug) && !RESERVED.has(slug)) return slug;
  let n = 2;
  while (taken(`${slug}-${n}`)) n += 1;
  return `${slug}-${n}`;
}
