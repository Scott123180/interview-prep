import type { ScaleTrack } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { type AiRuntime, createAiRuntime, createPromptLoader } from '../ai/index.ts';
import { calibrationRequest, createCalibration } from './calibration.ts';
import { makeRole } from './testing.ts';

const track: ScaleTrack = {
  id: 'em',
  name: 'Engineering manager',
  levels: [
    { id: 'em', name: 'EM', summary: 'Runs one team.' },
    { id: 'senior_em', name: 'Senior EM', summary: 'Runs several teams.' },
  ],
};
const answer = { level: 'senior_em', confidence: 'high', rationale: 'Scope fits.', evidence: [{ source: 'job_description', text: 'Lead 2 teams' }] };

const runtime = (calibration: unknown): Promise<AiRuntime> =>
  createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: '/nonexistent/ai.yaml', fakeScript: { complete: { 'calibration/system': calibration } } });

describe('calibration prompts', () => {
  it('load as calibration prompts with the declared variables', async () => {
    const prompts = createPromptLoader();
    expect(await prompts.load('calibration/system')).toMatchObject({ job: 'calibration', variables: [] });
    expect((await prompts.load('calibration/role')).variables).toEqual(['company', 'title', 'track_name', 'level_name', 'job_description', 'levels']);
  });

  it('send the role fields and every level of its track, and say what was not given', async () => {
    const prompts = createPromptLoader();
    const text = await calibrationRequest(prompts, makeRole({ company: 'Northwind', title: 'Senior EM', levelName: 'M2', jobDescription: 'Lead 2 teams.' }), track);
    expect(text).toContain('Company: Northwind');
    expect(text).toContain('Job title: Senior EM');
    expect(text).toContain('Track: Engineering manager');
    expect(text).toContain("The company's level name: M2");
    expect(text).toContain('Lead 2 teams.');
    expect(text).toContain('- senior_em: Senior EM. Runs several teams.');
    const bare = await calibrationRequest(prompts, makeRole(), track);
    expect(bare).toContain("The company's level name: not given");
    expect(bare).toMatch(/# Job description\n\nnot given/);
  });
});

describe('createCalibration().suggest', () => {
  it('asks the calibration job once and returns its answer', async () => {
    const ai = await runtime(answer);
    expect(await createCalibration(ai).suggest(makeRole(), track)).toEqual(answer);
    expect(ai.fake!.calls).toEqual([expect.objectContaining({ kind: 'complete', promptId: 'calibration/system', model: 'claude-opus-5-5', effort: 'medium' })]);
  });

  it('fails with the typed failure when the provider fails', async () => {
    const ai = await runtime({ fail: 'not_signed_in' });
    await expect(createCalibration(ai).suggest(makeRole(), track)).rejects.toMatchObject({ name: 'AiFailure', kind: 'not_signed_in' });
  });

  it('treats a level off the track as an unusable answer', async () => {
    const ai = await runtime({ ...answer, level: 'staff' });
    await expect(createCalibration(ai).suggest(makeRole(), track)).rejects.toMatchObject({ name: 'AiFailure', kind: 'invalid_output' });
  });
});
