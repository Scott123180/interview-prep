import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type OfferInput, OfferInputSchema, OfferTermsSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { FERROUS_ROLE, NORTHWIND_ROLE, offerSetup, summary } from './testing.ts';

const tempDir = useTempDir();

const NORTHWIND: OfferInput = OfferInputSchema.parse({
  levelName: 'Senior EM', level: 'senior_em', base: 245000, bonusPercent: 15, equity: { kind: 'rsu', value: 600000, years: 4, cliffMonths: 12 }, signOn: 40000,
  team: { name: 'Autonomy platform', size: 14 }, teamMatch: true, decideBy: '2027-01-30',
});
const FERROUS: OfferInput = OfferInputSchema.parse({
  level: 'em', base: 230000, bonusPercent: 10, equity: { kind: 'options', percent: 0.08, strike: 4.1, years: 4, cliffMonths: 12 }, team: { name: 'Payments core', size: 9 }, decideBy: '2027-01-24',
});
const terms = (t: Record<string, unknown>) => OfferTermsSchema.parse(t);

describe('offer service: save, get, remove', () => {
  it('creates the role offer file, then replaces it keeping its creation time', async () => {
    // Arrange
    const { offers, folder, tick } = await offerSetup(await tempDir());
    // Act
    const first = await offers.save('northwind', NORTHWIND);
    tick();
    const second = await offers.save('northwind', { ...NORTHWIND, base: 250000 });
    // Assert
    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.offer).toMatchObject({ base: 250000, source: 'typed', created: first.offer.created });
    expect(second.offer.updated).not.toBe(first.offer.updated);
    expect(await readFile(join(folder, 'northwind.yaml'), 'utf8')).toContain('base: 250000');
  });

  it('refuses an unknown role', async () => {
    const { offers } = await offerSetup(await tempDir());
    await expect(offers.save('nobody', NORTHWIND)).rejects.toMatchObject({ code: 'not_found', status: 404 });
  });

  it('answers the form with no offer yet, the role and its track', async () => {
    const { offers } = await offerSetup(await tempDir());
    const form = await offers.form('ferrous');
    expect(form.offer).toBeNull();
    expect(form.role).toMatchObject({ slug: 'ferrous', levelName: 'EM II', level: { id: 'senior_em', name: 'Senior EM' } });
    expect(form.track.levels.map((l) => l.id)).toEqual(['em', 'senior_em']);
  });

  it('removes an offer, and says when there is none', async () => {
    const { offers, folder } = await offerSetup(await tempDir());
    await offers.save('northwind', NORTHWIND);
    expect(await offers.remove('northwind')).toEqual({ deleted: 'northwind' });
    await expect(readFile(join(folder, 'northwind.yaml'), 'utf8')).rejects.toThrow();
    await expect(offers.remove('northwind')).rejects.toMatchObject({ status: 404 });
  });
});

describe('offer service: view', () => {
  it('orders open offers by deadline and computes head, level, asked-for, year one and days left', async () => {
    // Arrange
    const { offers } = await offerSetup(await tempDir());
    await offers.save('northwind', NORTHWIND);
    await offers.save('ferrous', FERROUS);
    // Act
    const view = await offers.view();
    // Assert
    expect(view.today).toBe('2027-01-18');
    expect(view.open.map((o) => o.offer.slug)).toEqual(['ferrous', 'northwind']);
    const [ferrous, northwind] = view.open;
    expect(ferrous).toMatchObject({ head: 'Ferrous · EM II', levelName: 'EM', askedFor: 'Senior EM', daysLeft: 6, yearOne: { cash: 253000, options: true } });
    expect(northwind).toMatchObject({ head: 'Northwind · Senior EM', levelName: 'Senior EM', askedFor: null, daysLeft: 12, yearOne: { cash: 471750, rsu: 'counted' } });
    expect(view.steps.map((s) => s.kind)).toEqual(['more-time', 'counter-level', 'counter-package', 'team-match']);
    expect(view.mixedCurrencies).toBe(false);
    expect(view.coach.provider).toBe('fake');
  });

  it('lists roles at the offer stage without an offer, and the roles an offer can be added for', async () => {
    const other = summary({ slug: 'kestrel', company: 'Kestrel', stage: 'interviewing' });
    const gone = summary({ slug: 'old', company: 'Old', stage: 'offer', archived: true });
    const { offers } = await offerSetup(await tempDir(), [NORTHWIND_ROLE, FERROUS_ROLE, other, gone]);
    await offers.save('northwind', NORTHWIND);
    const view = await offers.view();
    expect(view.missing).toEqual([{ slug: 'ferrous', company: 'Ferrous', title: 'EM, Payments' }]);
    expect(view.roles.map((r) => r.slug)).toEqual(['ferrous', 'kestrel']);
  });

  it('puts decided offers and offers of archived roles under decided', async () => {
    const archived = { ...FERROUS_ROLE, archived: true };
    const { offers } = await offerSetup(await tempDir(), [NORTHWIND_ROLE, archived]);
    await offers.save('northwind', { ...NORTHWIND, status: 'declined' });
    await offers.save('ferrous', FERROUS);
    const view = await offers.view();
    expect(view.open).toEqual([]);
    expect(view.decided.map((d) => [d.offer.slug, d.reason])).toEqual([['ferrous', 'archived'], ['northwind', 'declined']]);
    expect(view.steps).toEqual([]);
  });

  it('lists unreadable files and offers of unknown roles as issues', async () => {
    const { offers, folder } = await offerSetup(await tempDir());
    await offers.save('northwind', NORTHWIND);
    await writeFile(join(folder, 'ferrous.yaml'), 'role: ferrous\nbase: -1\n');
    await writeFile(join(folder, 'ghost.yaml'), 'role: ghost\n');
    const view = await offers.view();
    expect(view.open.map((o) => o.offer.slug)).toEqual(['northwind']);
    expect(view.issues).toEqual([
      { file: join(folder, 'ferrous.yaml'), field: 'base', message: 'Use 0 or more.' },
      { file: join(folder, 'ghost.yaml'), field: 'role', message: 'There is no role "ghost" in your library.' },
    ]);
  });

  it('flags mixed currencies and a level that is not on the role track', async () => {
    const { offers } = await offerSetup(await tempDir());
    await offers.save('northwind', { ...NORTHWIND, currency: 'EUR', level: 'staff' });
    await offers.save('ferrous', FERROUS);
    const view = await offers.view();
    expect(view.mixedCurrencies).toBe(true);
    expect(view.open.find((o) => o.offer.slug === 'northwind')).toMatchObject({ levelName: null, warnings: ["The offer's level is not on the Engineering manager track."] });
  });

  it('answers an empty view without a library', async () => {
    const { offers } = await offerSetup(await tempDir(), [], { library: false });
    expect(await offers.view()).toMatchObject({ library: false, open: [], decided: [], missing: [], steps: [], priorities: [] });
  });
});

describe('offer service: priorities and status', () => {
  it('stores priorities in list order and shows them in the view', async () => {
    const { offers } = await offerSetup(await tempDir());
    expect(await offers.setPriorities(['remote', 'scope', 'scope'])).toEqual({ priorities: ['scope', 'remote'] });
    expect((await offers.view()).priorities).toEqual(['scope', 'remote']);
  });

  it('marks an offer declined and reopens it', async () => {
    const { offers } = await offerSetup(await tempDir());
    await offers.save('ferrous', FERROUS);
    expect((await offers.setStatus('ferrous', 'declined')).status).toBe('declined');
    expect((await offers.view()).decided.map((d) => d.reason)).toEqual(['declined']);
    await offers.setStatus('ferrous', 'open');
    expect((await offers.view()).open).toHaveLength(1);
    await expect(offers.setStatus('northwind', 'open')).rejects.toMatchObject({ status: 404 });
  });
});

describe('offer service: terms from the inbox', () => {
  it('creates the offer from terms, marked as from the inbox item', async () => {
    const { offers } = await offerSetup(await tempDir());
    const applied = await offers.applyTerms('ferrous', terms({ base: 230000, decideBy: '2027-01-24' }), '2027-01-17-ferrous-offer');
    expect(applied.before).toBeNull();
    expect(applied.summary).toBe('Offer terms: Ferrous · EM II');
    const form = await offers.form('ferrous');
    expect(form.offer).toMatchObject({ base: 230000, decideBy: '2027-01-24', status: 'open', source: 'inbox', sourceRef: '2027-01-17-ferrous-offer' });
    expect(applied.after).toEqual({ slug: 'ferrous', updated: form.offer!.updated });
  });

  it('changes only the given fields of an existing offer and returns its earlier text', async () => {
    const { offers, folder, tick } = await offerSetup(await tempDir());
    await offers.save('ferrous', FERROUS);
    const earlier = await readFile(join(folder, 'ferrous.yaml'), 'utf8');
    tick();
    const applied = await offers.applyTerms('ferrous', terms({ base: 240000 }), 'item');
    expect(applied.before).toEqual({ text: earlier });
    expect((await offers.form('ferrous')).offer).toMatchObject({ base: 240000, bonusPercent: 10, source: 'typed' });
  });

  it('refuses terms that say nothing and terms that break the offer rules', async () => {
    const { offers } = await offerSetup(await tempDir());
    await expect(offers.applyTerms('ferrous', terms({}), 'item')).rejects.toMatchObject({ code: 'validation_failed' });
    await expect(offers.applyTerms('ferrous', terms({ strike: 3 }), 'item')).rejects.toMatchObject({ code: 'validation_failed' });
  });

  it('restores the earlier text exactly, or removes an offer the terms created', async () => {
    const { offers, folder, tick } = await offerSetup(await tempDir());
    await offers.save('ferrous', FERROUS);
    const earlier = await readFile(join(folder, 'ferrous.yaml'), 'utf8');
    tick();
    const changed = await offers.applyTerms('ferrous', terms({ base: 1 }), 'item');
    await offers.restore('ferrous', changed.before, changed.after.updated);
    expect(await readFile(join(folder, 'ferrous.yaml'), 'utf8')).toBe(earlier);
    const created = await offers.applyTerms('northwind', terms({ base: 2 }), 'item');
    await offers.restore('northwind', created.before, created.after.updated);
    expect((await offers.form('northwind')).offer).toBeNull();
  });

  it('refuses to restore an offer changed since the terms were applied', async () => {
    const { offers, tick } = await offerSetup(await tempDir());
    const created = await offers.applyTerms('ferrous', terms({ base: 2 }), 'item');
    tick();
    await offers.save('ferrous', FERROUS);
    await expect(offers.restore('ferrous', created.before, created.after.updated)).rejects.toMatchObject({ code: 'changed_since', status: 409 });
  });

  it('refuses to bring back an offer deleted since the terms were applied', async () => {
    const { offers, folder } = await offerSetup(await tempDir());
    await offers.save('ferrous', FERROUS);
    const changed = await offers.applyTerms('ferrous', terms({ base: 1 }), 'item');
    await offers.remove('ferrous');
    await expect(offers.restore('ferrous', changed.before, changed.after.updated)).rejects.toMatchObject({ code: 'changed_since' });
    await expect(readFile(join(folder, 'ferrous.yaml'), 'utf8')).rejects.toThrow();
  });

  it('names the offer subject for the coach, or null without one', async () => {
    const { offers } = await offerSetup(await tempDir());
    await offers.save('ferrous', FERROUS);
    expect(await offers.subjectLabel('ferrous')).toBe('Ferrous · EM II');
    expect(await offers.subjectLabel('northwind')).toBeNull();
  });
});
