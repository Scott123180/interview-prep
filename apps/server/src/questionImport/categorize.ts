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

/** A last word this short is a whole word, not a stem: "exec" must not match "execution" (038). */
const SHORT_WORD = 4;
const ENDINGS = '(?:s|es|d|ed|er|ers|ing)?';
const matchers = new Map<string, (haystack: string) => boolean>();

/**
 * Whether the normalized phrase starts a word of the (normalized, space-prefixed) haystack. A
 * phrase whose last word has five letters or more may run on ("underperform" matches
 * "underperforming"); a shorter last word takes only a plain ending ("exec" matches "execs", not
 * "execution"; "grow" matches "growing", not "growth").
 */
function matcherOf(phrase: string): (haystack: string) => boolean {
  let match = matchers.get(phrase);
  if (!match) {
    const last = phrase.slice(phrase.lastIndexOf(' ') + 1);
    if (last.length > SHORT_WORD) match = (h) => h.includes(` ${phrase}`);
    else {
      const re = new RegExp(` ${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${ENDINGS}(?= |$)`, 'u');
      match = (h) => re.test(h);
    }
    matchers.set(phrase, match);
  }
  return match;
}

/** How many of the item's phrases match in the haystack. */
const hits = (haystack: string, item: Named) => phrasesOf(item).filter((p) => matcherOf(p)(haystack)).length;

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
