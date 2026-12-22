import { TodayViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { INPUT, picksApp } from './picksTesting.ts';

const setup = picksApp();

describe('Today route', () => {
  it('answers Today with the plan week', async () => {
    const { send } = await setup();
    await send('POST', '/plan', INPUT);
    const today = TodayViewSchema.parse(await (await send('GET', '/today')).json());
    expect(today).toMatchObject({ library: true, today: '2026-12-22', plan: { week: 1, done: 0, planned: 2, items: [{ title: 'Tuesday drill' }] }, lastSession: null, inbox: { new: 0 }, unconfirmed: [] });
  });

  it('says when there is no library', async () => {
    const { send } = await setup(false);
    expect(TodayViewSchema.parse(await (await send('GET', '/today')).json())).toMatchObject({ library: false, plan: null, upcoming: [] });
  });
});
