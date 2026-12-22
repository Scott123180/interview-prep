import { describe, expect, it } from 'vitest';
import type { Role } from '@interview-prep/shared';
import { readRoleText, renderRoleFile } from './roleFile.ts';

const FILE = '/lib/roles/acme-em/role.yaml';
const AT = '2026-12-18T10:00:00.000Z';

const full: Role = {
  slug: 'acme-em',
  company: 'Acme',
  title: 'EM, Platform',
  track: 'em',
  levelName: 'M2',
  level: {
    id: 'senior_em', status: 'confirmed', setBy: 'ai', confidence: 'high', rationale: 'Scope fits.',
    evidence: [{ source: 'job_description', text: 'Lead 2 teams' }], forLevelName: 'M2', at: AT, confirmedAt: AT,
  },
  suggestion: { id: 'director', confidence: 'low', rationale: 'Maybe.', evidence: [{ source: 'title', text: 'EM' }], forLevelName: 'M2', at: AT },
  stage: 'interviewing',
  applied: '2026-12-02',
  next: { date: '2027-01-14', label: 'Onsite' },
  rounds: [{ name: 'Screen', date: '2026-12-02', done: true }, { name: 'Onsite', date: null, done: false }],
  contacts: [{ name: 'J. Okafor', relation: 'Recruiter', email: 'j@example.com' }, { name: 'P. Rao', relation: null, email: null }],
  links: [{ label: 'Posting', url: 'https://example.com/job' }],
  values: [],
  jobDescription: 'Lead two teams.\nHire.',
  notes: 'Referral.',
  lesson: null,
  archived: false,
  created: AT,
  updated: AT,
};

describe('readRoleText', () => {
  it('maps the snake_case file to a role named by its folder', () => {
    const read = readRoleText('company: Acme\ntitle: EM\ntrack: ic\nlevel_name: L6\njob_description: Build things\n', FILE, 'acme-em');
    expect(read).toMatchObject({ ok: true, role: { slug: 'acme-em', company: 'Acme', track: 'ic', levelName: 'L6', jobDescription: 'Build things', stage: 'researching', level: null, created: null } });
  });

  it('reports invalid YAML for the whole file', () => {
    const read = readRoleText('company: [unclosed\n', FILE, 'acme-em');
    expect(read).toMatchObject({ ok: false, issue: { file: FILE, field: '(file)' } });
  });

  it('names the field of a schema error, and "Required." for a missing one', () => {
    expect(readRoleText('company: Acme\ntitle: EM\ntrack: em\nstage: onsite\n', FILE, 'acme-em')).toMatchObject({ ok: false, issue: { file: FILE, field: 'stage' } });
    expect(readRoleText('company: Acme\ntrack: em\n', FILE, 'acme-em')).toMatchObject({ ok: false, issue: { field: 'title', message: 'Required.' } });
  });

  it('refuses a file that is not a mapping', () => {
    expect(readRoleText('- a\n- b\n', FILE, 'acme-em')).toMatchObject({ ok: false, issue: { field: '(file)' } });
  });
});

describe('renderRoleFile', () => {
  it('round-trips a full role through readRoleText', () => {
    expect(readRoleText(renderRoleFile(full), FILE, 'acme-em')).toEqual({ ok: true, role: full });
  });

  it('round-trips accepted company values with their sources', () => {
    const values = [{ name: 'Safety first', description: 'Stop the line.', sources: ['https://x.example/values'] }, { name: 'Own it', sources: ['https://x.example/a'] }];
    const text = renderRoleFile({ ...full, values });
    expect(text).toContain('values:\n  - name: Safety first');
    expect(readRoleText(text, FILE, 'acme-em')).toEqual({ ok: true, role: { ...full, values } });
  });

  it('leaves out empty optional keys and uses snake_case', () => {
    const text = renderRoleFile({ ...full, level: null, suggestion: null, next: null, rounds: [], contacts: [], links: [], jobDescription: null, notes: null, applied: null, levelName: null });
    expect(text).not.toMatch(/level:|suggestion:|next:|rounds:|contacts:|links:|values:|job_description:|notes:|applied:|level_name:/);
    expect(text).toContain('company: Acme');
  });
});
