import { type CodingView, type Language, LANGUAGES } from '@interview-prep/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { saveCode } from './api.ts';

export const CODE_SAVE_DELAY_MS = 800;

type Code = Partial<Record<Language, string>>;

export interface CodeDraft {
  language: Language;
  /** The languages the problem offers, in the app's order (033). */
  languages: Language[];
  /** The code of the current language. */
  code: string;
  /** "", "Saving…", "Saved", or the error message of the last save. */
  status: string;
  failed: boolean;
  change: (code: string) => void;
  switchLanguage: (language: Language) => void;
  reset: () => void;
  /** The code to run now; the run saves it, so nothing stays pending. Await `flush()` before sending it, so no queued older save lands after. */
  take: () => { language: Language; code: string };
  /** Save what is pending now; sending an answer or ending waits for this. */
  flush: () => Promise<void>;
}

/** Each language the problem offers starts from the saved code, else the starter code (033: up to seven). */
const startingCode = (coding: CodingView): Code =>
  Object.fromEntries(LANGUAGES.filter((l) => coding.code[l] !== undefined || coding.problem?.languages[l]).map((l) => [l, coding.code[l] ?? coding.problem?.languages[l]?.starter ?? '']));

/** The code of a coding round, saved about a second after the last edit (FR-006); one save at a time, in order. */
export function useCodeDraft(id: string, coding: CodingView, onEdit?: () => void): CodeDraft {
  const [language, setLanguage] = useState<Language>(coding.language);
  const [code, setCode] = useState<Code>(() => startingCode(coding));
  const [languages] = useState(() => LANGUAGES.filter((l) => l in startingCode(coding)));
  const [status, setStatus] = useState({ text: '', failed: false });
  const pending = useRef<{ language: Language; code: string } | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const queue = useRef<Promise<void>>(Promise.resolve());
  /** Counts take() calls: a save that fails after a run took newer code must not come back. */
  const takes = useRef(0);
  const edited = useRef(onEdit);
  useEffect(() => {
    edited.current = onEdit;
  }, [onEdit]);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const body = pending.current;
    if (!body) return queue.current;
    pending.current = undefined;
    setStatus({ text: 'Saving…', failed: false });
    const taken = takes.current;
    queue.current = queue.current.then(async () => {
      const result = await saveCode(id, body);
      // A failed save stays pending (unless newer code replaced it, or a run saved newer code) so the next save retries it.
      if (!result.ok && taken === takes.current) pending.current ??= body;
      setStatus(result.ok ? { text: 'Saved', failed: false } : { text: result.error.message, failed: true });
    });
    return queue.current;
  }, [id]);

  useEffect(() => () => void flush(), [flush]);

  const schedule = useCallback((next: { language: Language; code: string }) => {
    pending.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), CODE_SAVE_DELAY_MS);
  }, [flush]);

  const change = useCallback((text: string) => {
    setCode((c) => ({ ...c, [language]: text }));
    schedule({ language, code: text });
    edited.current?.();
  }, [language, schedule]);

  return {
    language,
    languages,
    code: code[language] ?? '',
    status: status.text,
    failed: status.failed,
    change,
    // The other language's code becomes current on the server at once (it is what Run and the interviewer use).
    switchLanguage: (next) => {
      if (next === language) return;
      void flush().then(() => {
        // An edit in the new language made meanwhile is newer: its own save makes the language current.
        pending.current ??= { language: next, code: code[next] ?? '' };
        return flush();
      });
      setLanguage(next);
      edited.current?.();
    },
    reset: () => change(coding.problem?.languages[language]?.starter ?? ''),
    take: () => {
      clearTimeout(timer.current);
      pending.current = undefined;
      takes.current += 1;
      return { language, code: code[language] ?? '' };
    },
    flush,
  };
}
