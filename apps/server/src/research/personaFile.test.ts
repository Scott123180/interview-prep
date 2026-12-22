import type { PersonaSuggestion } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { parseFrontMatter } from '../content/index.ts';
import { personaBaseId, personaFileText } from './personaFile.ts';

const persona: PersonaSuggestion = { state: 'pending', name: 'Safety-minded hiring manager', pushback: 'high', description: 'Calm and methodical.', rounds: ['hiring manager'], sources: [1] };

describe('personaFileText', () => {
  it('writes a 002 interviewer persona marked as from research, with its role and source addresses', () => {
    const text = personaFileText(persona, { role: 'northwind-em', company: 'Northwind', day: '2026-12-22', urls: ['https://reports.example/n'] });
    const parsed = parseFrontMatter(text);

    expect(parsed.ok && parsed.data).toEqual({
      name: 'Safety-minded hiring manager',
      kind: 'interviewer',
      pushback: 'high',
      rounds: ['hiring manager'],
      source: 'research',
      role: 'northwind-em',
      sources: ['https://reports.example/n'],
    });
    expect(parsed.ok && parsed.body).toBe('Calm and methodical.\n\nBuilt from research on Northwind (2026-12-22). Candidate reports, not a real person.');
  });

  it('leaves out rounds when there are none', () => {
    expect(personaFileText({ ...persona, rounds: [] }, { role: 'r', company: 'C', day: '2026-12-22', urls: ['https://x.example'] })).not.toContain('rounds');
  });
});

describe('personaBaseId', () => {
  it('joins the role and the persona name as an id', () => {
    expect(personaBaseId('northwind-em', 'Safety-minded Hiring Manager!')).toBe('northwind-em-safety-minded-hiring-manager');
  });

  it('keeps the id short enough for a file name', () => {
    expect(personaBaseId('a'.repeat(70), 'b'.repeat(70)).length).toBeLessThanOrEqual(80);
  });
});
