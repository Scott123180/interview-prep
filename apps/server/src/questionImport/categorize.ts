import type { Category, ImportDraft, Taxonomy } from '@interview-prep/shared';
import { slugify } from '../content/index.ts';
import { normalizeText } from './normalize.ts';

/** A category choice and how it was made (research R3). */
export interface CategoryGuess {
  category?: string;
  subcategory?: string;
  guess: 'file' | 'keywords' | 'none';
  note?: string;
}

type Named = { id: string; name: string; keywords?: string[] | undefined };
type Fields = Pick<ImportDraft, 'text' | 'title' | 'category' | 'subcategory' | 'tags'>;

/** An item named by its id, by a name or id spelled differently (`people_management`), or by its name. */
const findNamed = <T extends Named>(items: readonly T[], value: string): T | undefined =>
  items.find((item) => item.id === value || item.id === slugify(value) || slugify(item.name) === slugify(value));

/** The item's name, its id and its keywords, as normalized phrases. */
const phrasesOf = (item: Named) => [item.name, item.id, ...(item.keywords ?? [])].map(normalizeText).filter(Boolean);

/** How many of the phrases start a word in the (normalized, space-prefixed) haystack. */
const hits = (haystack: string, item: Named) => phrasesOf(item).filter((p) => haystack.includes(` ${p}`)).length;

/** The best subcategory by keywords: 2 per subcategory phrase, 1 per category phrase; first wins ties. */
function bestByKeywords(categories: readonly Category[], haystack: string): { category: Category; subcategory: string } | undefined {
  let best: { category: Category; subcategory: string; score: number } | undefined;
  for (const category of categories) {
    const base = hits(haystack, category);
    for (const sub of category.subcategories) {
      const score = base + 2 * hits(haystack, sub);
      if (score > 0 && score > (best?.score ?? 0)) best = { category, subcategory: sub.id, score };
    }
  }
  return best;
}

const haystackOf = (f: Fields) => ` ${normalizeText([f.title ?? '', f.text, ...(f.tags ?? [])].join(' '))}`;

const withNote = (g: CategoryGuess, note: string | undefined): CategoryGuess => (note ? { ...g, note } : g);

/** Category and subcategory inside a category given by the file. */
function withinCategory(category: Category, fields: Fields): CategoryGuess {
  const named = fields.subcategory === undefined ? undefined : findNamed(category.subcategories, fields.subcategory);
  if (named) return { category: category.id, subcategory: named.id, guess: 'file' };
  const note = fields.subcategory === undefined ? undefined : `The file's subcategory "${fields.subcategory}" is not in ${category.name}.`;
  const subcategory = bestByKeywords([category], haystackOf(fields))?.subcategory ?? category.subcategories[0]?.id;
  return withNote(subcategory ? { category: category.id, subcategory, guess: 'keywords' } : { guess: 'none' }, note);
}

/** The file's category if it names one in the taxonomy, else a keyword guess, else none. */
export function guessCategory(taxonomy: Taxonomy, fields: Fields): CategoryGuess {
  const named = fields.category === undefined ? undefined : findNamed(taxonomy.categories, fields.category);
  if (named) return withinCategory(named, fields);
  const note = fields.category === undefined ? undefined : `The file's category "${fields.category}" is not in the taxonomy.`;
  const best = bestByKeywords(taxonomy.categories, haystackOf(fields));
  return withNote(best ? { category: best.category.id, subcategory: best.subcategory, guess: 'keywords' } : { guess: 'none' }, note);
}
