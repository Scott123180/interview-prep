import type { DesignView } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createPromptLoader } from '../ai/index.ts';
import { checkDesign, designRequest } from './designReview.ts';

const MIN = 60_000;
const phase = (id: DesignView['phases'][number]['id'], name: string, budgetMs: number, usedMs: number, state: DesignView['phases'][number]['state']) => ({ id, name, budgetMs, usedMs, state });
const design: DesignView = {
  phase: 'high-level',
  phases: [
    phase('requirements', 'Requirements', 5 * MIN, 7 * MIN, 'done'),
    phase('estimates', 'Estimates', 5 * MIN, 0, 'skipped'),
    phase('api', 'API', 5 * MIN, 0, 'skipped'),
    phase('data-model', 'Data model', 5 * MIN, 0, 'skipped'),
    phase('high-level', 'High-level design', 10 * MIN, 4 * MIN + 30_000, 'current'),
    phase('deep-dive', 'Deep dive', 10 * MIN, 0, 'upcoming'),
    phase('wrap-up', 'Wrap-up', 5 * MIN, 0, 'upcoming'),
  ],
  suggested: null,
  diagram: 'Components: Client; API server\nConnections: Client → API server',
  notes: '- 100M redirects/day',
};
const loader = createPromptLoader();

describe('designRequest', () => {
  it('gives the grader the phase timeline, the final diagram text and the notes', async () => {
    const text = await designRequest(loader, design);
    expect(text).toContain('# System design');
    expect(text).toContain('- Requirements: 7:00 used of 5:00 (done), id requirements');
    expect(text).toContain('- Estimates: 0:00 used of 5:00 (skipped)');
    expect(text).toContain('- Deep dive: 0:00 used of 10:00 (not reached)');
    expect(text).toContain('Components: Client; API server');
    expect(text).toContain('- 100M redirects/day');
  });

  it('says when nothing was drawn or noted, and is empty for other sessions', async () => {
    const text = await designRequest(loader, { ...design, diagram: 'The diagram is empty.', notes: '' });
    expect(text).toContain('The diagram is empty.');
    expect(text).toContain('(no notes)');
    expect(await designRequest(loader, undefined)).toBe('');
  });
});

describe('checkDesign', () => {
  it('builds the per-phase review in seconds with the grader comments, dropping unknown phases', () => {
    const checked = checkDesign(design, { phases: [{ id: 'requirements', comment: 'Clear scope.' }, { id: 'lunch', comment: 'x' }], diagramComments: ['Add a cache.'] });
    expect(checked.phases[0]).toEqual({ id: 'requirements', name: 'Requirements', budget: 300, used: 420, reached: true, comment: 'Clear scope.' });
    expect(checked.phases[1]).toMatchObject({ id: 'estimates', reached: false, comment: '' });
    expect(checked.phases[4]).toMatchObject({ used: 270, reached: true });
    expect(checked.phases).toHaveLength(7);
    expect(checked.comments).toEqual(['Add a cache.']);
  });

  it('cuts long comments and drops empty ones, and copes with no design answer', () => {
    const checked = checkDesign(design, { diagramComments: ['x'.repeat(400), '  '] });
    expect(checked.comments).toEqual([`${'x'.repeat(299)}…`]);
    expect(checkDesign(design, {}).comments).toEqual([]);
    expect(checkDesign(design, { diagramComments: Array.from({ length: 8 }, (_, i) => `c${i}`) }).comments).toHaveLength(6);
  });
});
