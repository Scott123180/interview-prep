import { startsWord, type Question, type Taxonomy, type Theme } from '@interview-prep/shared';

/**
 * How well a question matches a role's confirmed themes (FR-016, research R3, D-159): per theme,
 * 3 when a theme phrase starts a word of a tag, else 2 in the subcategory's name, id or keywords,
 * else 1 in the title or text, else 0; summed over the themes.
 */
type Scored = Pick<Question, 'tags' | 'category' | 'subcategory' | 'title' | 'text'>;

function subcategoryText(question: Scored, taxonomy: Taxonomy): string {
  const sub = taxonomy.categories.find((c) => c.id === question.category)?.subcategories.find((s) => s.id === question.subcategory);
  return [question.subcategory, sub?.name ?? '', ...(sub?.keywords ?? [])].join(' · ');
}

function themeMatch(question: Scored, theme: Theme, subcategory: string): number {
  const phrases = [theme.name, ...theme.keywords];
  const any = (text: string) => phrases.some((p) => startsWord(text, p));
  if (question.tags.some((tag) => any(tag))) return 3;
  if (any(subcategory)) return 2;
  return any(`${question.title} ${question.text}`) ? 1 : 0;
}

export function themeScore(question: Scored, themes: readonly Theme[], taxonomy: Taxonomy): number {
  if (themes.length === 0) return 0;
  const subcategory = subcategoryText(question, taxonomy);
  return themes.reduce((sum, theme) => sum + themeMatch(question, theme, subcategory), 0);
}
