import type { RoleThemes } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { jdFingerprint, readThemesText, renderThemesFile } from './themesFile.ts';

const FILE = '/lib/roles/acme/themes.yaml';

const themes: RoleThemes = {
  status: 'confirmed',
  themes: [
    { name: 'Scaling teams', keywords: ['scaling', 'hiring'], quote: 'Experience scaling teams', setBy: 'ai' },
    { name: 'On-call health', keywords: ['on-call'], quote: null, setBy: 'you' },
  ],
  extractedWith: { provider: 'claude', model: 'claude-opus-5-5', effort: 'low' },
  extractedAt: '2026-12-19T10:00:00.000Z',
  confirmedAt: '2026-12-19T10:02:00.000Z',
  jobDescriptionHash: '4f1c2a9be0d3c771',
  leftOut: 1,
};

describe('themes file', () => {
  it('renders and reads back the same themes', () => {
    const text = renderThemesFile(themes);
    expect(text).toContain('set_by: you');
    expect(text).not.toContain('quote: null');
    expect(readThemesText(text, FILE)).toEqual({ ok: true, themes });
  });

  it('reads a hand-written file with only status and themes', () => {
    const read = readThemesText('status: suggested\nthemes:\n  - { name: Safety, keywords: [safety], set_by: you }\n', FILE);
    expect(read).toEqual({ ok: true, themes: { status: 'suggested', themes: [{ name: 'Safety', keywords: ['safety'], quote: null, setBy: 'you' }], extractedWith: null, extractedAt: null, confirmedAt: null, jobDescriptionHash: null, leftOut: 0 } });
  });

  it('names the file and the field of a problem', () => {
    expect(readThemesText('status: confirmed\nthemes:\n  - { name: Safety, keywords: [], set_by: ai }\n', FILE)).toEqual({ ok: false, issue: { file: FILE, field: 'themes.0.keywords', message: 'Give at least one keyword.' } });
    expect(readThemesText('status: [', FILE)).toMatchObject({ ok: false, issue: { file: FILE, field: '(file)' } });
    expect(readThemesText('- a list', FILE)).toMatchObject({ ok: false, issue: { field: '(file)' } });
  });
});

describe('jdFingerprint', () => {
  it('is 16 hex characters of the trimmed text, and null without a text', () => {
    expect(jdFingerprint('  Lead two teams.\n')).toMatch(/^[0-9a-f]{16}$/);
    expect(jdFingerprint('  Lead two teams.\n')).toBe(jdFingerprint('Lead two teams.'));
    expect(jdFingerprint('Lead three teams.')).not.toBe(jdFingerprint('Lead two teams.'));
    expect(jdFingerprint(null)).toBeNull();
  });
});
