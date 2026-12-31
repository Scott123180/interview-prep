import type { Extension } from '@codemirror/state';
import type { Language } from '@interview-prep/shared';

/**
 * Each language's highlighting, loaded on demand (033): the editor chunk carries none of them, and
 * a language's mode is fetched the first time it is shown. Ruby has no CodeMirror 6 package, so it
 * uses the legacy stream mode.
 */
const LOADERS: Record<Language, () => Promise<Extension>> = {
  python: async () => (await import('@codemirror/lang-python')).python(),
  typescript: async () => (await import('@codemirror/lang-javascript')).javascript({ typescript: true }),
  javascript: async () => (await import('@codemirror/lang-javascript')).javascript(),
  java: async () => (await import('@codemirror/lang-java')).java(),
  cpp: async () => (await import('@codemirror/lang-cpp')).cpp(),
  go: async () => (await import('@codemirror/lang-go')).go(),
  ruby: async () => {
    const [{ StreamLanguage }, { ruby }] = await Promise.all([import('@codemirror/language'), import('@codemirror/legacy-modes/mode/ruby')]);
    return StreamLanguage.define(ruby);
  },
};

const loaded = new Map<Language, Promise<Extension>>();

/** The language's mode; a failed load gives plain text, since highlighting is not needed to edit. */
export function loadMode(language: Language): Promise<Extension> {
  let mode = loaded.get(language);
  if (!mode) {
    mode = LOADERS[language]().catch(() => []);
    loaded.set(language, mode);
  }
  return mode;
}
