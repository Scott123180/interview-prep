import { z } from 'zod';

/** The languages of coding rounds (021, 033 D-518), in the order the language list shows them. */
export const LANGUAGES = ['python', 'typescript', 'javascript', 'java', 'cpp', 'go', 'ruby'] as const;
export const LanguageSchema = z.enum(LANGUAGES);
export type Language = z.infer<typeof LanguageSchema>;
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = {
  python: 'Python',
  typescript: 'TypeScript',
  javascript: 'JavaScript',
  java: 'Java',
  cpp: 'C++',
  go: 'Go',
  ruby: 'Ruby',
};
/** The code's file, in the session folder and in the run's folder (data-model.md Language). */
export const SOLUTION_FILES: Readonly<Record<Language, string>> = {
  python: 'solution.py',
  typescript: 'solution.ts',
  javascript: 'solution.js',
  java: 'Solution.java',
  cpp: 'solution.cpp',
  go: 'solution.go',
  ruby: 'solution.rb',
};
export const DEFAULT_LANGUAGE: Language = 'python';
