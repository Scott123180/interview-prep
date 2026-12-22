import { type RoleThemes, THEME_LIMITS, type ThemesInput, ThemesInputSchema } from '@interview-prep/shared';

/** One theme row while editing: keywords as comma-separated text; the quote is carried, not edited. */
export interface ThemeRow {
  name: string;
  keywords: string;
  quote: string | null;
}

export const rowsOf = (themes: RoleThemes | null): ThemeRow[] =>
  (themes?.themes ?? []).map((t) => ({ name: t.name, keywords: t.keywords.join(', '), quote: t.quote }));

export const emptyRow = (): ThemeRow => ({ name: '', keywords: '', quote: null });

const splitKeywords = (text: string) => text.split(',').map((k) => k.trim()).filter(Boolean);

/** The rows as the save body; blank rows are dropped; problems are named "Theme <n> …" (FR-013). */
export function toInput(rows: readonly ThemeRow[]): { ok: true; input: ThemesInput } | { ok: false; message: string } {
  const kept = rows.filter((r) => r.name.trim() !== '' || r.keywords.trim() !== '');
  const body = { themes: kept.map((r) => ({ name: r.name.trim(), keywords: splitKeywords(r.keywords), ...(r.quote ? { quote: r.quote } : {}) })) };
  const parsed = ThemesInputSchema.safeParse(body);
  if (parsed.success) return { ok: true, input: parsed.data };
  const issue = parsed.error.issues[0]!;
  const [, index, field] = issue.path;
  if (typeof index !== 'number') return { ok: false, message: kept.length === 0 ? 'Keep at least one theme.' : `Keep at most ${THEME_LIMITS.themes} themes.` };
  return { ok: false, message: `Theme ${index + 1} ${field === 'keywords' ? 'keywords' : 'name'}: ${issue.message}` };
}
