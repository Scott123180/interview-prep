import { IMPORT_LIMITS } from '@interview-prep/shared';

/** Text for comparison: compatibility forms folded, lower case, punctuation and symbols as spaces, spacing collapsed (research R4). */
export function normalizeText(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The source name for a collection: no control characters, single spaces, at most 80 characters. */
export function cleanSourceLabel(label: string): string {
  // eslint-disable-next-line no-control-regex
  const clean = label.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return clean.slice(0, IMPORT_LIMITS.maxSourceLabel).trim() || 'files';
}
