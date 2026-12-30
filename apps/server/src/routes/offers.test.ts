import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, OfferFormSchema, OfferSchema, OffersViewSchema, RoleDetailSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';

// The offers API (024): the view, the form data, save, status, delete and priorities.

const tempDir = useTempDir();
const NOW = new Date(2027, 0, 18, 12).getTime();

async function setupApp() {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml') });
  const app = createApp({ env: {}, homeDir: dir, content, ai, roles: { now: () => NOW } });
  const send = (method: string, path: string, body?: unknown) =>
    app.request(`http://localhost/api${path}`, { method, headers: { 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  const res = await send('POST', '/roles', { company: 'Ferrous Pay', title: 'EM, Payments', track: 'em', levelName: 'EM II' });
  const role = RoleDetailSchema.parse(await res.json()).role.slug;
  return { send, libraryDir, role };
}

const OFFER = { level: 'em', base: 230000, bonusPercent: 10, equity: { kind: 'options', percent: 0.08, strike: 4.1, years: 4, cliffMonths: 12 }, decideBy: '2027-01-24' };

describe('offers routes', () => {
  it('saves an offer (201, then 200), shows it in the view and in the form', async () => {
    // Arrange
    const { send, role, libraryDir } = await setupApp();
    // Act
    const created = await send('PUT', `/offers/${role}`, OFFER);
    const replaced = await send('PUT', `/offers/${role}`, { ...OFFER, base: 235000 });
    // Assert
    expect(created.status).toBe(201);
    expect(replaced.status).toBe(200);
    expect(OfferSchema.parse(await replaced.json()).base).toBe(235000);
    const view = OffersViewSchema.parse(await (await send('GET', '/offers')).json());
    expect(view.open.map((o) => [o.head, o.yearOne.cash])).toEqual([['Ferrous Pay · EM II', 258500]]);
    const form = OfferFormSchema.parse(await (await send('GET', `/offers/${role}`)).json());
    expect(form.offer?.base).toBe(235000);
    expect(await readFile(join(libraryDir, 'offers', `${role}.yaml`), 'utf8')).toContain('base: 235000');
  });

  it('names every bad field and writes nothing', async () => {
    const { send, role, libraryDir } = await setupApp();
    const res = await send('PUT', `/offers/${role}`, { base: -1, bonusPercent: 500, decideBy: 'soon' });
    expect(res.status).toBe(422);
    const error = ApiErrorSchema.parse(await res.json()).error;
    expect(error.fields?.map((f) => f.field)).toEqual(['base', 'bonusPercent', 'decideBy']);
    await expect(readFile(join(libraryDir, 'offers', `${role}.yaml`), 'utf8')).rejects.toThrow();
  });

  it('answers 404 for an unknown role and for a missing offer', async () => {
    const { send, role } = await setupApp();
    expect((await send('GET', '/offers/nobody')).status).toBe(404);
    expect((await send('PUT', '/offers/nobody', OFFER)).status).toBe(404);
    expect((await send('DELETE', `/offers/${role}`)).status).toBe(404);
    expect((await send('PUT', `/offers/${role}/status`, { status: 'declined' })).status).toBe(404);
  });

  it('marks an offer declined, then deletes it', async () => {
    const { send, role } = await setupApp();
    await send('PUT', `/offers/${role}`, OFFER);
    const status = await send('PUT', `/offers/${role}/status`, { status: 'declined' });
    expect(OfferSchema.parse(await status.json()).status).toBe('declined');
    expect((await send('PUT', `/offers/${role}/status`, { status: 'maybe' })).status).toBe(422);
    expect(await (await send('DELETE', `/offers/${role}`)).json()).toEqual({ deleted: role });
  });

  it('saves priorities in list order and refuses unknown ones', async () => {
    const { send } = await setupApp();
    const res = await send('PUT', '/priorities', { priorities: ['remote', 'level'] });
    expect(await res.json()).toEqual({ priorities: ['level', 'remote'] });
    expect((await send('PUT', '/priorities', { priorities: ['money'] })).status).toBe(422);
    expect(OffersViewSchema.parse(await (await send('GET', '/offers')).json()).priorities).toEqual(['level', 'remote']);
  });
});
