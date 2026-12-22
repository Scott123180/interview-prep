import { findQuote, type Role, THEME_LIMITS, type Theme, type ThemesAnswer, ThemesAnswerSchema } from '@interview-prep/shared';
import { AiFailure, type AiRuntime, type FailureSource, type PromptLoader } from '../ai/index.ts';

export const THEMES_PROMPT_ID = 'extraction/themes-system';
const REQUEST_PROMPT_ID = 'extraction/themes-role';
/** One structured answer at the extraction job's effort over one job description. */
export const THEMES_TIMEOUT_MS = 120_000;

/** The request for one role: its company, title and job description, nothing else (FR-009, D-158). */
export function themesRequest(prompts: PromptLoader, role: Role): Promise<string> {
  return prompts.render(REQUEST_PROMPT_ID, { company: role.company, title: role.title, job_description: role.jobDescription ?? '' });
}

export interface CheckedThemes {
  themes: Theme[];
  leftOut: number;
}

/** Keep the themes whose quote is in the job description (the shared quote rule), at most eight (FR-011). */
export function checkThemes(answer: ThemesAnswer, jobDescription: string, source: FailureSource): CheckedThemes {
  const found = answer.themes.flatMap((t) => {
    const quote = findQuote(jobDescription, t.quote);
    return quote !== undefined && quote.length <= THEME_LIMITS.quote ? [{ name: t.name, keywords: t.keywords, quote, setBy: 'ai' as const }] : [];
  });
  if (found.length === 0) throw new AiFailure('invalid_output', source, 'No theme quote was found in the job description');
  // A repeated name could not be confirmed as is (the save refuses duplicates), so the first one wins.
  const names = new Set<string>();
  const unique = found.filter((t) => !names.has(t.name.toLowerCase()) && names.add(t.name.toLowerCase()));
  return { themes: unique.slice(0, THEME_LIMITS.themes), leftOut: answer.themes.length - found.length };
}

/** One `extraction` job call per request; failures are thrown as typed AiFailures (no fallback). */
export function createThemeExtraction(ai: AiRuntime) {
  const job = ai.forJob('extraction');
  return {
    setting: () => job.setting(),
    async extract(role: Role): Promise<CheckedThemes> {
      const [system, prompt, setting] = await Promise.all([ai.prompts.render(THEMES_PROMPT_ID), themesRequest(ai.prompts, role), job.setting()]);
      const answer = await job.complete({ promptId: THEMES_PROMPT_ID, system, prompt, schema: ThemesAnswerSchema, timeoutMs: THEMES_TIMEOUT_MS });
      return checkThemes(answer, role.jobDescription ?? '', setting.provider);
    },
  };
}
