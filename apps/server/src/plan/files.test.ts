import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { IntakeFile } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { PLAN } from './testing.ts';
import { appendPlanLine, readIntakeText, readPlanLog, readPlanText, renderIntakeFile, renderPlanFile } from './files.ts';

const tempDir = useTempDir();

const INTAKE: IntakeFile = {
  tracks: ['em'],
  target_levels: { em: 'senior_em' },
  weeks: 4,
  weekly_hours: 5,
  days: ['mon', 'sat'],
  roles: ['northwind'],
  self_ratings: { behavioral: 4 },
  notes: 'Line one\nLine two',
  saved: '2026-12-21T09:00:00.000Z',
};


describe('intake.yaml', () => {
  it('round-trips the contract example', () => {
    const text = renderIntakeFile(INTAKE);
    expect(text).toMatch(/^tracks:\n {2}- em\ntarget_levels:\n {2}em: senior_em\nweeks: 4\n/);
    expect(readIntakeText(text, 'intake.yaml')).toEqual({ ok: true, intake: INTAKE });
  });

  it('names the file and the field of a problem', () => {
    expect(readIntakeText('tracks: []\nweekly_hours: 5\ndays: [mon]\nweeks: 2\n', '/lib/intake.yaml')).toEqual({ ok: false, issue: { file: '/lib/intake.yaml', field: 'tracks', message: 'Pick at least one direction.' } });
    expect(readIntakeText('tracks: [em\n', 'f')).toMatchObject({ ok: false, issue: { field: '(file)' } });
  });
});

describe('plan.yaml', () => {
  it('round-trips the plan with readable keys', () => {
    const text = renderPlanFile(PLAN);
    expect(text).toContain('start: 2026-12-21\nweekly_minutes: 300\nrules:\n');
    expect(readPlanText(text, 'plan.yaml')).toEqual({ ok: true, plan: PLAN });
  });

  it('reports schema problems and cross-field problems with their field', () => {
    const bad = renderPlanFile({ ...PLAN, weeks: [{ theme: 'x', items: [{ ...PLAN.weeks[0]!.items[0]!, layer: 'ghost' }] }] });
    expect(readPlanText(bad, 'p')).toMatchObject({ ok: false, issue: { field: 'weeks.0.items.0.layer' } });
    expect(readPlanText('start: 2026-12-21\n', 'p')).toMatchObject({ ok: false, issue: { field: 'weekly_minutes' } });
  });
});

describe('changes.jsonl', () => {
  const line = { id: 'p1', at: '2026-12-21T09:00:00.000Z', source: 'generation' as const, summary: 'Built', before: { plan: null }, after: { generated: '2026-12-21T09:00:00.000Z' } };

  it('reads changes and undo lines, reports bad lines by number and gives the next id', () => {
    const text = [JSON.stringify(line), '', 'not json', JSON.stringify({ id: 'p2', at: line.at, undo: 'p1' })].join('\n');
    const log = readPlanLog(text, 'changes.jsonl');
    expect(log.lines).toEqual([line]);
    expect(log.undone.get('p1')).toBe(line.at);
    expect(log.issues).toEqual([{ file: 'changes.jsonl', field: 'line 3', message: 'Not a plan change: expected a change or an undo line.' }]);
    expect(log.nextId).toBe('p3');
  });

  it('appends on a new line when a hand edit left none', async () => {
    const file = join(await tempDir(), 'changes.jsonl');
    await writeFile(file, JSON.stringify(line));
    await appendPlanLine(file, { id: 'p2', at: line.at, undo: 'p1' });
    expect((await readFile(file, 'utf8')).split('\n')).toHaveLength(3);
  });
});
