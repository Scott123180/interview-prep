import { readdir } from 'node:fs/promises';
import { TrendsViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { feedbackMd, sessionMd, writeSessions } from '../history/testing.ts';
import { picksApp } from './picksTesting.ts';

const setup = picksApp();
const ID = '2026-12-20-behavioral-hiring-manager';

async function listAll(dir: string): Promise<string[]> {
  return (await readdir(dir, { recursive: true })).sort();
}

describe('Trends route', () => {
  it('answers the type averages, weakest items and delivery of the last 30 days, writing nothing', async () => {
    const { send, libraryDir } = await setup();
    await writeSessions(libraryDir!, {
      [`${ID}/session.md`]: sessionMd({ id: ID, started: '2026-12-20T10:00:00.000Z', ended: '2026-12-20T10:30:00.000Z', delivery: [{ answer: 1 }] }),
      [`${ID}/feedback.md`]: feedbackMd(ID),
    });
    const before = await listAll(libraryDir!);
    const view = TrendsViewSchema.parse(await (await send('GET', '/trends')).json());
    expect(view).toMatchObject({
      library: true, today: '2026-12-22', from: '2026-11-22',
      types: [{ type: 'behavioral', name: 'Behavioral', mean: 4, sessions: 1, readiness: null }],
      weakest: [{ id: 'structure', mean: 4, previous: null, change: null }],
      delivery: { answers: 1, averageSeconds: 10, fillersPerMinute: 0, wpm: 120 },
    });
    expect(await listAll(libraryDir!)).toEqual(before);
  });

  it('says when there is no library', async () => {
    const { send } = await setup(false);
    expect(TrendsViewSchema.parse(await (await send('GET', '/trends')).json())).toMatchObject({ library: false, types: [], weakest: [], delivery: null });
  });
});
