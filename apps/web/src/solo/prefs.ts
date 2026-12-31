import { DEFAULT_SOLO_FILTERS, type Language, LanguageSchema, type SoloFilters, type SoloTimer, SoloTimerSchema } from '@interview-prep/shared';

/** Solve in and Timer from Solve problems: the solving screen's defaults, kept in this browser (D-564). */
export interface SoloPrefs {
  language: Language;
  timer: SoloTimer;
}

const KEY = 'interview-prep.solo';
const DEFAULT_PREFS: SoloPrefs = { language: 'python', timer: 'off' };

export function readPrefs(): SoloPrefs {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as Partial<SoloPrefs> | null;
    return {
      language: LanguageSchema.safeParse(raw?.language).data ?? DEFAULT_PREFS.language,
      timer: SoloTimerSchema.safeParse(raw?.timer).data ?? DEFAULT_PREFS.timer,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function writePrefs(prefs: SoloPrefs): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Blocked storage: the choice lasts for this page only.
  }
}

/** The filters stay while the app is open (wireframe setup note 9), not across restarts. */
let filters: SoloFilters = DEFAULT_SOLO_FILTERS;
export const soloFilters = {
  get: () => filters,
  set: (next: SoloFilters) => void (filters = next),
  reset: () => void (filters = DEFAULT_SOLO_FILTERS),
};
