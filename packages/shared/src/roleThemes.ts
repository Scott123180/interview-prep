import { z } from 'zod';
import { AiUsedSchema } from './practiceApi.ts';

/**
 * Job description themes of a role (specs/011-practice-for-role/data-model.md):
 * `roles/<slug>/themes.yaml` (snake_case), the extraction answer, the edit body and the API view.
 */

export const THEME_LIMITS = { name: 60, keyword: 40, keywords: 6, quote: 300, themes: 8, answer: 12 } as const;
export const THEME_STATUSES = ['suggested', 'confirmed'] as const;
export const ThemeStatusSchema = z.enum(THEME_STATUSES);
export type ThemeStatus = z.infer<typeof ThemeStatusSchema>;

const words = (max: number) => z.string().trim().min(1, 'Must not be empty.').max(max, `Use at most ${max} characters.`);
const NameSchema = words(THEME_LIMITS.name);
const KeywordsSchema = z
  .array(words(THEME_LIMITS.keyword))
  .min(1, 'Give at least one keyword.')
  .max(THEME_LIMITS.keywords, `Give at most ${THEME_LIMITS.keywords} keywords.`);
const QuoteSchema = words(THEME_LIMITS.quote);
const IsoSchema = z.iso.datetime({ message: 'Use an ISO date and time, like 2026-12-21T10:00:00.000Z.' });

const ThemeFileSchema = z.object({ name: NameSchema, keywords: KeywordsSchema, quote: QuoteSchema.optional(), set_by: z.enum(['ai', 'you']) });

/** `roles/<slug>/themes.yaml` (contracts/files.md). */
export const ThemesFileSchema = z.object({
  status: ThemeStatusSchema,
  extracted_with: AiUsedSchema.optional(),
  extracted_at: IsoSchema.optional(),
  confirmed_at: IsoSchema.optional(),
  job_description_hash: z.string().regex(/^[0-9a-f]{16}$/, 'Use 16 lower-case hex characters.').optional(),
  left_out: z.number().int().min(0).default(0),
  themes: z.array(ThemeFileSchema).min(1, 'List at least one theme.').max(THEME_LIMITS.themes, `List at most ${THEME_LIMITS.themes} themes.`),
});
export type ThemesFile = z.infer<typeof ThemesFileSchema>;

/** One theme as the API sends it. */
export const ThemeSchema = z.object({ name: z.string(), keywords: z.array(z.string()), quote: z.string().nullable(), setBy: z.enum(['ai', 'you']) });
export type Theme = z.infer<typeof ThemeSchema>;

/** The themes of a role (data-model.md RoleThemes). */
export const RoleThemesSchema = z.object({
  status: ThemeStatusSchema,
  themes: z.array(ThemeSchema),
  extractedWith: AiUsedSchema.nullable(),
  extractedAt: z.string().nullable(),
  confirmedAt: z.string().nullable(),
  jobDescriptionHash: z.string().nullable(),
  leftOut: z.number().int().min(0),
});
export type RoleThemes = z.infer<typeof RoleThemesSchema>;

/** The extraction job's answer (D-158). */
export const ThemesAnswerSchema = z.object({
  themes: z.array(z.object({ name: NameSchema, keywords: KeywordsSchema, quote: QuoteSchema })).min(1).max(THEME_LIMITS.answer),
});
export type ThemesAnswer = z.infer<typeof ThemesAnswerSchema>;

/** PUT /api/roles/:slug/themes: the list the person saves, which confirms it. */
export const ThemesInputSchema = z.object({
  themes: z
    .array(z.object({ name: NameSchema, keywords: KeywordsSchema, quote: QuoteSchema.optional() }))
    .min(1, 'Keep at least one theme.')
    .max(THEME_LIMITS.themes, `Keep at most ${THEME_LIMITS.themes} themes.`)
    .superRefine((themes, ctx) => {
      const seen = new Set<string>();
      themes.forEach((t, i) => {
        const key = t.name.toLowerCase();
        if (seen.has(key)) ctx.addIssue({ code: 'custom', path: [i, 'name'], message: `"${t.name}" is listed twice.` });
        seen.add(key);
      });
    }),
});
export type ThemesInput = z.infer<typeof ThemesInputSchema>;
