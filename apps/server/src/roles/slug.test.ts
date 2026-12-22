import { describe, expect, it } from 'vitest';
import { roleSlug } from './slug.ts';

describe('roleSlug', () => {
  it('joins company and title in lowercase with hyphens, without accents', () => {
    expect(roleSlug('Northwind Robotics', 'Senior EM, Autonomy Platform', () => false)).toBe('northwind-robotics-senior-em-autonomy-platform');
    expect(roleSlug('Café Ltd', 'Staff Engineer', () => false)).toBe('cafe-ltd-staff-engineer');
  });

  it('cuts a long slug to 60 characters at a hyphen', () => {
    const slug = roleSlug('A very long company name indeed', 'Principal engineer for the platform infrastructure group', () => false);
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug.endsWith('-')).toBe(false);
    expect(slug).toBe('a-very-long-company-name-indeed-principal-engineer-for-the');
  });

  it('numbers the slug when the folder is taken', () => {
    const taken = new Set(['acme-em', 'acme-em-2']);
    expect(roleSlug('Acme', 'EM', (s) => taken.has(s))).toBe('acme-em-3');
  });

  it('never takes a slug the app routes use, like "new"', () => {
    expect(roleSlug('New', '東京', () => false)).toBe('new-2');
  });

  it('falls back to "role" when nothing usable is left', () => {
    expect(roleSlug('東京', '!!!', () => false)).toBe('role');
  });
});
