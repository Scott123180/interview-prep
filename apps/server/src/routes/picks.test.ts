import { ApiErrorSchema, PicksViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { INPUT, picksApp } from './picksTesting.ts';

const setup = picksApp();

const picksOf = async (response: Response) => PicksViewSchema.parse(await response.json());

describe('pick routes', () => {
  it('refuses to word picks without a library', async () => {
    const { send } = await setup(false);
    expect(await picksOf(await send('GET', '/picks'))).toMatchObject({ library: false, hasPlan: false, pick: null });
    expect((await send('POST', '/picks/refresh', {})).status).toBe(409);
  });

  it('answers no pick before a plan, then the pick, its wording and Not today', async () => {
    const { send } = await setup();
    expect(await picksOf(await send('GET', '/picks'))).toMatchObject({ library: true, hasPlan: false, pick: null });
    await send('POST', '/plan', INPUT);
    expect(await picksOf(await send('GET', '/picks'))).toMatchObject({ hasPlan: true, wording: 'pending', pick: { title: 'Tuesday drill' } });
    const worded = await picksOf(await send('POST', '/picks/refresh', {}));
    expect(worded).toMatchObject({ wording: 'coach', pick: { title: 'Tuesday drill', reasons: ['Do the Tuesday drill tonight.'] } });
    const aside = await picksOf(await send('POST', '/picks/not-today', { key: worded.pick!.key }));
    expect(aside.pick?.title).toBe('Saturday drill');
    const unknown = await send('POST', '/picks/not-today', { key: 'item:i99' });
    expect(unknown.status).toBe(404);
    expect(ApiErrorSchema.parse(await unknown.json()).error.message).toBe('That pick is no longer offered.');
    expect((await send('POST', '/picks/not-today', {})).status).toBe(400);
  });
});
