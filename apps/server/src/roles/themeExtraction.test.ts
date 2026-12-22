import { describe, expect, it } from 'vitest';
import { AiFailure, createAiRuntime } from '../ai/index.ts';
import { fakeAi } from '../test-helpers.ts';
import { makeRole } from './testing.ts';
import { checkThemes, createThemeExtraction, themesRequest } from './themeExtraction.ts';

const JD = 'Lead 2 teams through their tech leads. You own on-call health and hiring in a growth year.';
const role = makeRole({ company: 'Northwind', title: 'Senior EM', jobDescription: JD, notes: 'Private note', contacts: [{ name: 'J. Okafor', relation: 'Recruiter', email: 'j@x.example' }] });
const theme = (name: string, quote: string) => ({ name, keywords: [name.toLowerCase()], quote });

describe('themesRequest', () => {
  it('holds only the company, the title and the job description', async () => {
    const text = await themesRequest((await fakeAi()).prompts, role);
    expect(text).toContain('Company: Northwind');
    expect(text).toContain('Job title: Senior EM');
    expect(text).toContain(JD);
    expect(text).not.toContain('Private note');
    expect(text).not.toContain('Okafor');
  });
});

describe('checkThemes', () => {
  it('keeps themes whose quote is in the job description, with the exact passage', () => {
    const checked = checkThemes({ themes: [theme('Hiring', 'hiring in a  growth year'), theme('Safety', 'safety culture first')] }, JD, 'fake');
    expect(checked).toEqual({ themes: [{ name: 'Hiring', keywords: ['hiring'], quote: 'hiring in a growth year', setBy: 'ai' }], leftOut: 1 });
  });

  it('keeps at most eight themes', () => {
    const many = Array.from({ length: 10 }, (_, i) => theme(`T${i}`, 'on-call health'));
    expect(checkThemes({ themes: many }, JD, 'fake').themes).toHaveLength(8);
  });

  it('keeps the first of themes with the same name, so the list can be confirmed as is', () => {
    const checked = checkThemes({ themes: [theme('Hiring', 'hiring in a growth year'), theme('hiring', 'on-call health')] }, JD, 'fake');
    expect(checked.themes.map((t) => t.quote)).toEqual(['hiring in a growth year']);
  });

  it('fails as invalid output when no theme is left', () => {
    expect(() => checkThemes({ themes: [theme('Safety', 'not there')] }, JD, 'fake')).toThrow(AiFailure);
  });
});

describe('createThemeExtraction', () => {
  it('makes one extraction job call and returns the checked themes', async () => {
    const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: '/nonexistent/ai.yaml', fakeScript: { complete: { 'extraction/themes-system': { themes: [theme('Hiring', 'hiring in a growth year')] } } } });
    const extraction = createThemeExtraction(ai);
    expect(await extraction.extract(role)).toMatchObject({ themes: [{ name: 'Hiring' }], leftOut: 0 });
    expect(await extraction.setting()).toEqual({ provider: 'fake', model: 'claude-opus-5-5', effort: 'low' });
  });
});
