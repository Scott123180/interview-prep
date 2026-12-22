import { describe, expect, it } from 'vitest';
import { ageInDays, briefFileName, newestBriefName, readBriefText, renderBriefFile, toBrief } from './briefFile.ts';
import { sampleFront } from './testing.ts';

const FILE = '/lib/roles/acme/research/2026-12-22-brief.md';


describe('renderBriefFile and readBriefText', () => {
  it('round-trip the front matter', () => {
    const read = readBriefText(renderBriefFile(sampleFront), FILE);
    expect(read).toEqual({ ok: true, front: sampleFront });
  });

  it('write a readable body with sections, citations, suggestions and numbered sources', () => {
    const text = renderBriefFile(sampleFront);
    const body = text.slice(text.indexOf('\n---\n') + 5);

    expect(body).toContain('# Northwind Robotics — research brief');
    expect(body).toContain('Researched 2026-12-22 by claude / claude-opus-5-5 (medium) for "Senior EM".');
    expect(body).toContain('1 finding without a source was left out.');
    expect(body).toContain('## Products and strategy\n\n- Three robot lines. [1][2]');
    expect(body).toContain('## Recent news\n\nNothing found with a source.');
    expect(body).toContain('- Company values (accepted): Safety first — Stop the line. [2]');
    expect(body).toContain('1. [Fleet \\[data\\] blog](https://northwind.example/blog) — Oct 2026, accessed 2026-12-22');
  });

  it('report a problem naming the file and the field', () => {
    const broken = renderBriefFile(sampleFront).replace('sources: [ 1, 2 ]', 'sources: [ 9 ]').replace(/sources:\n {10}- 1\n {10}- 2/, 'sources:\n          - 9');
    const read = readBriefText(broken, FILE);
    expect(read).toEqual({ ok: false, issue: { file: FILE, field: 'sections.0.findings.0.sources.0', message: 'Source 9 is not in the sources list.' } });
  });

  it('report a file without front matter', () => {
    expect(readBriefText('# just text', FILE)).toMatchObject({ ok: false, issue: { file: FILE, field: '(file)' } });
  });
});

describe('brief file names', () => {
  it('name a brief by its local day', () => {
    expect(briefFileName('2026-12-22')).toBe('2026-12-22-brief.md');
  });

  it('choose the newest brief and ignore other files', () => {
    expect(newestBriefName(['2026-11-18-brief.md', 'notes.md', '2026-12-22-brief.md', '2027-01-01-brief.md.bak', '.hidden'])).toBe('2026-12-22-brief.md');
    expect(newestBriefName(['notes.md'])).toBeUndefined();
  });
});

describe('toBrief', () => {
  it('counts whole local days and marks briefs older than 30 days stale', () => {
    const now = new Date(2026, 11, 22, 9, 0).getTime();
    expect(ageInDays(new Date(2026, 11, 21, 23, 0).toISOString(), now)).toBe(1);
    expect(ageInDays(new Date(2026, 10, 18, 8, 0).toISOString(), now)).toBe(34);
    const brief = toBrief({ ...sampleFront, generated_at: new Date(2026, 10, 18, 8, 0).toISOString() }, FILE, now);
    expect(brief).toMatchObject({ ageDays: 34, stale: true, file: FILE });
    expect(brief.suggestions.process).toBeNull();
    expect(brief.sources[1]!.published).toBeNull();
  });
});
