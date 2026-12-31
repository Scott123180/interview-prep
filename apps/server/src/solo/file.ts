import { type PracticeSource, type SessionFrontMatter, SOLO_CODING_TYPE, type SoloFrontMatter } from '@interview-prep/shared';
import { stringify } from 'yaml';
import { readSessionText, type SessionIssue } from '../practice/index.ts';

/** A solo attempt's front matter (specs/036-coding-practice-mode/data-model.md, D-560). */
export interface AttemptFile {
  id: string;
  started: string;
  status: 'active' | 'completed';
  level: string;
  question: string;
  solo: SoloFrontMatter;
}

export type AttemptRead = { ok: true; attempt: AttemptFile } | { ok: false; issue: SessionIssue };

/** Keys with an undefined value are left out of the file. */
const defined = <T extends object>(value: T) => Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined));

/** The whole `session.md`: front matter, then one readable heading (no transcript). */
export function renderAttempt(attempt: AttemptFile, title: string): string {
  const source: PracticeSource = { kind: 'question', question: attempt.question };
  const front = {
    id: attempt.id,
    started: attempt.started,
    status: attempt.status,
    type: SOLO_CODING_TYPE,
    level: attempt.level,
    source,
    questions: [attempt.question],
    solo: defined(attempt.solo),
  };
  const yaml = stringify(front, { flowCollectionPadding: false, collectionStyle: 'any' });
  return `---\n${yaml}---\n# Solo coding · ${title.replace(/\n/g, ' ')}\n`;
}

const notSolo = (file: string): AttemptRead => ({ ok: false, issue: { file, field: 'solo', message: 'This session is not a solo coding attempt.' } });

function fromFrontMatter(fm: SessionFrontMatter & { solo: SoloFrontMatter }): AttemptFile {
  return { id: fm.id, started: fm.started, status: fm.status === 'completed' ? 'completed' : 'active', level: fm.level, question: fm.questions[0] ?? '', solo: fm.solo };
}

/** Read an attempt file; a problem names the file and the field (constitution IV). */
export function readAttempt(text: string, file: string): AttemptRead {
  const read = readSessionText(text, file);
  if (!read.ok) return read;
  const fm = read.record.frontMatter;
  if (!fm.solo || fm.type !== SOLO_CODING_TYPE || fm.questions.length !== 1) return notSolo(file);
  return { ok: true, attempt: fromFrontMatter({ ...fm, solo: fm.solo }) };
}
