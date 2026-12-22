import { describe, expect, it } from 'vitest';
import { createPromptLoader } from '../ai/index.ts';
import { COMPANY_VALUES_ID, companyValuesText, valuesFor, withCompanyValues } from './companyValues.ts';
import { gradingContext } from './context.ts';
import { createGraderPrompts } from './graderPrompts.ts';
import { rubric, sessionView } from './testing.ts';

const northwind = {
  company: 'Northwind Robotics',
  values: [
    { name: 'Safety first', description: 'Stop the line when a rollout looks unsafe.', sources: ['https://x.example/v'] },
    { name: 'Own the outcome', sources: ['https://x.example/v'] },
  ],
};
const roleSession = (type = 'behavioral') => sessionView({ setup: { ...sessionView().setup, type, role: { slug: 'northwind' } } });
const content = { rubrics: [rubric({ categories: ['behavioral', 'people-management', 'open-ended'] })], questionsById: new Map(), scale: { tracks: { em: { name: 'EM', levels: [{ id: 'senior_em', name: 'Senior EM', summary: 'S.' }] }, ic: { name: 'IC', levels: [{ id: 'staff', name: 'Staff', summary: 'S.' }] } } } };

describe('valuesFor', () => {
  it('applies to behavioral and people-management sessions for a role with values', () => {
    expect(valuesFor(roleSession('behavioral'), northwind)).toBe(northwind);
    expect(valuesFor(roleSession('people-management'), northwind)).toBe(northwind);
  });

  it('does not apply to other types, general sessions or roles without values', () => {
    expect(valuesFor(roleSession('open-ended'), northwind)).toBeUndefined();
    expect(valuesFor(sessionView(), northwind)).toBeUndefined();
    expect(valuesFor(roleSession(), { company: 'N', values: [] })).toBeUndefined();
    expect(valuesFor(roleSession(), undefined)).toBeUndefined();
  });
});

describe('withCompanyValues', () => {
  it('appends one company values dimension describing the values', () => {
    const merged = withCompanyValues(rubric(), northwind);
    const added = merged.dimensions.at(-1)!;
    expect(merged.dimensions).toHaveLength(rubric().dimensions.length + 1);
    expect(added).toEqual({
      id: COMPANY_VALUES_ID,
      name: 'Company values',
      description: "How the answers show Northwind Robotics's stated values: Safety first; Own the outcome.",
      signals: ['Safety first: Stop the line when a rollout looks unsafe.', 'Own the outcome'],
    });
  });
});

describe('companyValuesText', () => {
  it('asks the grader to score the dimension against each value', () => {
    const text = companyValuesText(northwind);
    expect(text).toContain('# Company values (Northwind Robotics)');
    expect(text).toContain('"company-values"');
    expect(text).toContain('- Safety first: Stop the line when a rollout looks unsafe.');
  });

  it('is empty without values', () => {
    expect(companyValuesText(undefined)).toBe('');
  });
});

describe('grading a role session with company values', () => {
  it('merges the dimension into the context and the grader request', async () => {
    const ctx = gradingContext(roleSession(), content, northwind);
    expect(ctx.values).toBe(northwind);
    expect(ctx.rubric?.dimensions.map((d) => d.id)).toContain(COMPANY_VALUES_ID);

    const request = await createGraderPrompts(createPromptLoader()).request(ctx);
    expect(request).toContain('## company-values: Company values');
    expect(request).toContain('# Company values (Northwind Robotics)');
  });

  it('leaves the rubric and request unchanged for a session it does not apply to', async () => {
    const ctx = gradingContext(roleSession('open-ended'), content, northwind);
    expect(ctx.values).toBeUndefined();
    expect(ctx.rubric?.dimensions.map((d) => d.id)).not.toContain(COMPANY_VALUES_ID);
    expect(await createGraderPrompts(createPromptLoader()).request(ctx)).not.toContain('Company values');
  });
});
