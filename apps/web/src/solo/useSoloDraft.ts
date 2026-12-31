import { type CodingProblemView, type Language, LANGUAGES, type SoloAttemptView, type SoloTimer } from '@interview-prep/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CodeDraft } from '../coding/index.ts';
import { createAttempt, saveAttemptCode } from './api.ts';

const SAVE_DELAY_MS = 800;

type Code = Partial<Record<Language, string>>;

export interface SoloDraftInput {
  problem: CodingProblemView;
  /** The open attempt being resumed, or null: nothing is saved until the first edit or run (FR-034). */
  attempt: SoloAttemptView | null;
  /** Solve in (Practice) when the problem has it. */
  language: Language;
  timer: SoloTimer;
  elapsed: () => number;
  onAttempt: (attempt: SoloAttemptView) => void;
}

const startingCode = (problem: CodingProblemView, attempt: SoloAttemptView | null): Code =>
  Object.fromEntries(LANGUAGES.filter((l) => problem.languages[l]).map((l) => [l, attempt?.code[l] ?? problem.languages[l]!.starter]));

/** The attempt's id; `created` when this call wrote it (with the code given), so no save is needed. */
type Ensured = { id: string | null; created: boolean; error?: string };

/** Creates the attempt once, at the first edit or run, with the code of that moment. */
function useEnsure(input: SoloDraftInput) {
  const id = useRef<string | null>(input.attempt?.id ?? null);
  const creating = useRef<Promise<Ensured> | null>(null);
  const latest = useRef(input);
  useEffect(() => {
    latest.current = input;
  });
  const ensure = useCallback((language: Language, code: string): Promise<Ensured> => {
    if (id.current) return Promise.resolve({ id: id.current, created: false });
    creating.current ??= createAttempt({ question: latest.current.problem.id, language, code, timer: latest.current.timer, elapsedMs: latest.current.elapsed() }).then((r) => {
      creating.current = null;
      if (!r.ok) return { id: null, created: false, error: r.error.message };
      id.current = r.data.id;
      latest.current.onAttempt(r.data);
      return { id: r.data.id, created: true };
    });
    return creating.current;
  }, []);
  return { ensure, id };
}

/** The solo attempt's code: one draft per language, saved about a second after the last edit, one save at a time. */
export function useSoloDraft(input: SoloDraftInput): CodeDraft & { ensure: () => Promise<string | null> } {
  const languages = LANGUAGES.filter((l) => input.problem.languages[l]);
  const [language, setLanguage] = useState<Language>(input.attempt?.language ?? (languages.includes(input.language) ? input.language : languages[0]!));
  const [code, setCode] = useState<Code>(() => startingCode(input.problem, input.attempt));
  const [status, setStatus] = useState({ text: '', failed: false });
  const { ensure, id } = useEnsure(input);
  const pending = useRef<{ language: Language; code: string } | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const elapsed = useRef(input.elapsed);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const body = pending.current;
    if (!body) return queue.current;
    pending.current = undefined;
    setStatus({ text: 'Saving…', failed: false });
    queue.current = queue.current.then(async () => {
      const made = await ensure(body.language, body.code);
      const result = made.id === null || made.created ? null : await saveAttemptCode(made.id, { ...body, elapsedMs: elapsed.current() });
      const ok = made.created || result?.ok === true;
      if (!ok) pending.current ??= body;
      setStatus(ok ? { text: 'Saved', failed: false } : { text: result && !result.ok ? result.error.message : (made.error ?? 'The attempt could not be saved.'), failed: true });
    });
    return queue.current;
  }, [ensure]);

  useEffect(() => () => void flush(), [flush]);

  const change = useCallback((text: string) => {
    setCode((c) => ({ ...c, [language]: text }));
    pending.current = { language, code: text };
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), SAVE_DELAY_MS);
  }, [language, flush]);

  return {
    language, languages, code: code[language] ?? '', status: status.text, failed: status.failed, change, flush,
    switchLanguage: (next) => {
      if (next === language) return;
      // The other language becomes current on the server once there is an attempt; a switch alone saves nothing.
      if (id.current) {
        void flush().then(() => {
          pending.current ??= { language: next, code: code[next] ?? '' };
          return flush();
        });
      }
      setLanguage(next);
    },
    reset: () => change(input.problem.languages[language]?.starter ?? ''),
    take: () => {
      clearTimeout(timer.current);
      pending.current = undefined;
      return { language, code: code[language] ?? '' };
    },
    ensure: () => ensure(language, code[language] ?? '').then((made) => made.id),
  };
}
