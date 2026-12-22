import type { RoleThemes, Theme, ThemesInput } from '@interview-prep/shared';
import type { CheckedThemes } from './themeExtraction.ts';

const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const unchanged = (t: ThemesInput['themes'][number], stored: Theme) =>
  t.name === stored.name && sameList(t.keywords, stored.keywords) && (t.quote ?? null) === stored.quote;

/** Newly extracted themes: suggested, replacing any earlier list (FR-012, FR-014). */
export function extractedThemes(checked: CheckedThemes, setting: NonNullable<RoleThemes['extractedWith']>, at: string, hash: string | null): RoleThemes {
  return { status: 'suggested', themes: checked.themes, extractedWith: setting, extractedAt: at, confirmedAt: null, jobDescriptionHash: hash, leftOut: checked.leftOut };
}

/**
 * The person's list, confirmed (FR-013): a theme equal to a stored one keeps its `setBy`, any other
 * is theirs; a quote survives only when a stored theme has it, so no quote is invented.
 */
export function savedThemes(input: ThemesInput, stored: RoleThemes | null, at: string): RoleThemes {
  const previous = stored?.themes ?? [];
  const quotes = new Set(previous.flatMap((t) => (t.quote === null ? [] : [t.quote])));
  const themes = input.themes.map((t): Theme => {
    const same = previous.find((p) => unchanged(t, p));
    const quote = t.quote !== undefined && quotes.has(t.quote) ? t.quote : null;
    return { name: t.name, keywords: t.keywords, quote, setBy: same?.setBy ?? 'you' };
  });
  return {
    status: 'confirmed',
    themes,
    extractedWith: stored?.extractedWith ?? null,
    extractedAt: stored?.extractedAt ?? null,
    confirmedAt: at,
    jobDescriptionHash: stored?.jobDescriptionHash ?? null,
    leftOut: stored?.leftOut ?? 0,
  };
}

/** The job description changed or was removed since the themes were extracted (FR-014). */
export const isThemesStale = (themes: RoleThemes | null, currentHash: string | null) =>
  themes !== null && themes.jobDescriptionHash !== null && themes.jobDescriptionHash !== currentHash;
