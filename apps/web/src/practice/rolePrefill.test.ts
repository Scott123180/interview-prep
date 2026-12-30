import type { PracticeSetup, Role } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { collections, personas, scale, taxonomy } from './fixtures.ts';
import { applyRole, clearRole } from './rolePrefill.ts';
import { defaultSetup, type SetupOptions } from './setupForm.ts';

const options: SetupOptions = {
  taxonomy: { ...taxonomy, categories: taxonomy.categories.map((c) => (c.id === 'behavioral' ? { ...c, rounds: ['values'] } : c.id === 'people-management' ? { ...c, rounds: ['management'] } : c)) },
  scale,
  personas: personas.map((p) => (p.id === 'bar-raiser' ? { ...p, rounds: ['bar raiser'] } : p)),
  collections,
};
const base: PracticeSetup = { ...defaultSetup(options), type: 'people-management', level: 'em' };
const mapping = (id: string, status: 'suggested' | 'confirmed') => ({ id, status, setBy: 'ai' as const, confidence: null, rationale: null, evidence: [], forLevelName: null, at: '2026-12-01T09:00:00.000Z', confirmedAt: null });
const role = (over: Partial<Pick<Role, 'track' | 'level'>> = {}): Pick<Role, 'slug' | 'track' | 'level'> => ({ slug: 'northwind', track: 'em', level: mapping('senior_em', 'confirmed'), ...over });

describe('applyRole', () => {
  it('keeps a full loop as it is, with the role and its level (023)', () => {
    const loop = { ...base, type: 'full-loop' };
    const { setup } = applyRole(loop, options, role(), 'Onsite: values, management');
    expect(setup).toMatchObject({ type: 'full-loop', persona: loop.persona, level: 'senior_em', role: { slug: 'northwind' } });
  });

  it('selects the confirmed level, the type the round names first and records the role and round', () => {
    const { setup, notes } = applyRole(base, options, role(), 'Onsite: values, management');
    expect(setup).toMatchObject({ level: 'senior_em', type: 'behavioral', source: { kind: 'category' }, role: { slug: 'northwind', round: 'Onsite: values, management' } });
    expect(notes).toEqual({ level: 'confirmed', laterType: undefined });
  });

  it('marks a suggested level, and keeps a level of the track when none is mapped', () => {
    expect(applyRole(base, options, role({ level: mapping('senior_em', 'suggested') }), undefined).notes.level).toBe('suggested');
    const none = applyRole({ ...base, level: 'senior' }, options, role({ level: null }), undefined);
    expect(none.setup.level).toBe('em');
    expect(none.notes.level).toBe('none');
    expect(applyRole(base, options, role({ level: null }), undefined).setup.level).toBe('em');
    expect(applyRole(base, options, role({ track: 'ic', level: mapping('gone', 'confirmed') }), undefined)).toMatchObject({ setup: { level: 'senior' }, notes: { level: 'none' } });
  });

  it('takes a coding round as a coding session since 021', () => {
    const { setup, notes } = applyRole(base, options, role(), 'Coding: data platform');
    expect(setup.type).toBe('coding');
    expect(notes.laterType).toBeUndefined();
  });

  it('picks the interviewer the round names with its pushback, and keeps a collection source', () => {
    const withCollection = { ...base, source: { kind: 'collection' as const, collection: 'loop' } };
    const { setup } = applyRole(withCollection, options, role(), 'Bar raiser (values)');
    expect(setup).toMatchObject({ persona: 'bar-raiser', pushback: 'high', type: 'behavioral', source: { kind: 'collection', collection: 'loop' } });
  });

  it("selects the role's research persona when the round names no interviewer, never another role's (018)", () => {
    const research = { ...personas[0]!, id: 'northwind-safety-hm', name: 'Safety HM', pushback: 'low' as const, role: 'northwind', source: 'research' as const };
    const other = { ...research, id: 'kestrel-hm', name: 'Kestrel HM', role: 'kestrel' };
    const withResearch = { ...options, personas: [...options.personas, research, other] };
    expect(applyRole(base, withResearch, role(), undefined).setup).toMatchObject({ persona: 'northwind-safety-hm', pushback: 'low' });
    expect(applyRole(base, withResearch, role(), 'Bar raiser (values)').setup.persona).toBe('bar-raiser');
    expect(applyRole(base, withResearch, { ...role(), slug: 'alder' }, undefined).setup.persona).toBe(base.persona);
    const general = clearRole(applyRole(base, withResearch, role(), undefined).setup, withResearch);
    expect(general.persona).toBe(base.persona);
    expect(general.role).toBeUndefined();
    const switched = applyRole(applyRole(base, withResearch, role(), undefined).setup, withResearch, { ...role(), slug: 'alder' }, undefined).setup;
    expect(switched.persona).toBe(base.persona);
  });

  it('leaves type and interviewer alone without a round, and General drops only the role', () => {
    const { setup } = applyRole(base, options, role(), undefined);
    expect(setup).toEqual({ ...base, level: 'senior_em', role: { slug: 'northwind' } });
    expect(clearRole(setup)).toEqual({ ...base, level: 'senior_em' });
  });
});
