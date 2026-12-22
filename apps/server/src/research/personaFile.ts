import type { PersonaSuggestion } from '@interview-prep/shared';
import { stringify } from 'yaml';
import { slugify } from '../content/index.ts';

const ID_MAX = 80;

export interface PersonaFacts {
  role: string;
  company: string;
  /** The brief's local day. */
  day: string;
  /** The suggestion's source addresses. */
  urls: string[];
}

/** `<role-slug>-<name-slug>`, cut to a file-name-friendly length (research R7). */
export function personaBaseId(role: string, name: string): string {
  return slugify(`${role}-${name}`).slice(0, ID_MAX).replace(/-+$/, '');
}

/** A 002 interviewer persona file marked as from research, tied to its role (contracts/files.md). */
export function personaFileText(p: PersonaSuggestion, facts: PersonaFacts): string {
  const front = {
    name: p.name,
    kind: 'interviewer',
    pushback: p.pushback,
    ...(p.rounds.length > 0 ? { rounds: p.rounds } : {}),
    source: 'research',
    role: facts.role,
    sources: facts.urls,
  };
  const note = `Built from research on ${facts.company} (${facts.day}). Candidate reports, not a real person.`;
  return `---\n${stringify(front, { lineWidth: 0 })}---\n${p.description}\n\n${note}\n`;
}
