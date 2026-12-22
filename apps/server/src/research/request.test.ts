import type { ScaleTrack } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createPromptLoader } from '../ai/index.ts';
import { makeRole } from '../roles/testing.ts';
import { RESEARCH_PROMPT_ID, researchRequest } from './request.ts';

const track: ScaleTrack = { id: 'em', name: 'Engineering manager', levels: [{ id: 'senior_em', name: 'Senior EM', summary: 'Several teams.' }] };
const categories = [{ id: 'behavioral', name: 'Behavioral' }, { id: 'system-design', name: 'System design' }];
const prompts = createPromptLoader();

describe('research prompts', () => {
  it('are research-job prompt files with the declared variables', async () => {
    expect(await prompts.load(RESEARCH_PROMPT_ID)).toMatchObject({ job: 'research', variables: [] });
    expect((await prompts.load('research/company')).variables).toEqual(['company', 'title', 'track_name', 'level_name', 'app_level', 'job_description', 'today', 'categories']);
  });
});

describe('researchRequest', () => {
  it('sends the company, title, track, level names, job description, date and category ids', async () => {
    const level = { id: 'senior_em', status: 'confirmed' as const, setBy: 'ai' as const, confidence: null, rationale: null, evidence: [], forLevelName: null, at: '2026-12-01T00:00:00.000Z', confirmedAt: null };
    const role = makeRole({ company: 'Northwind Robotics', title: 'Senior EM', levelName: 'M2', level, jobDescription: 'Lead two teams.' });

    const text = await researchRequest(prompts, { role, track, categories, today: '2026-12-22' });

    for (const part of ['Company: Northwind Robotics', 'Role title: Senior EM', 'Track: Engineering manager', "The company's level name: M2", "Level on the candidate's scale: Senior EM", "Today's date: 2026-12-22", 'Lead two teams.', '- behavioral: Behavioral', '- system-design: System design']) {
      expect(text).toContain(part);
    }
  });

  it('never sends notes, contacts, links, the lesson or the timeline of the role', async () => {
    const role = makeRole({
      notes: 'PRIVATE-NOTE salary expectations',
      lesson: 'PRIVATE-LESSON',
      contacts: [{ name: 'PRIVATE-CONTACT', relation: 'Recruiter', email: 'private@example.com' }],
      links: [{ label: 'PRIVATE-LINK', url: 'https://private.example/offer' }],
      values: [{ name: 'PRIVATE-VALUE', sources: ['https://x.example'] }],
    });

    const text = await researchRequest(prompts, { role, track, categories, today: '2026-12-22' });

    expect(text).not.toMatch(/PRIVATE|private@example.com|private\.example/);
  });

  it('says what was not given', async () => {
    const text = await researchRequest(prompts, { role: makeRole(), track, categories, today: '2026-12-22' });
    expect(text).toContain("The company's level name: not given");
    expect(text).toContain("Level on the candidate's scale: not set");
    expect(text).toContain('# Job description (public posting)\n\nnot given');
  });
});
