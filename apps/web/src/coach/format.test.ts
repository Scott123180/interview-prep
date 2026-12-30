import { describe, expect, it } from 'vitest';
import { starterFor } from './format.ts';

describe('starterFor: Offers and negotiation (024)', () => {
  it('starts each negotiation step with a message naming the company', () => {
    expect(starterFor('offers', 'draft', 'Ferrous Pay')).toBe('Draft a short, friendly email to my Ferrous Pay recruiter asking for one more week to decide, so I can weigh my other offer.');
    expect(starterFor('offers', 'roleplay', 'Ferrous Pay')).toBe("Let's role-play my call with the Ferrous Pay recruiter. You play the recruiter; I'll open with my counter. Stay in character until I say \"feedback\".");
    expect(starterFor('offers', 'team', 'Northwind')).toBe('Give me questions to ask each team in the Northwind team match.');
  });

  it('compares all offers without a step or an offer', () => {
    expect(starterFor('offers', null)).toBe('Help me compare my offers against what matters to me.');
    expect(starterFor('offers', 'roleplay')).toBe("Let's role-play my call with the recruiter. You play the recruiter; I'll open with my counter. Stay in character until I say \"feedback\".");
  });

  it('keeps the other modes as they were', () => {
    expect(starterFor('ask', null)).toBe('');
    expect(starterFor('prep', null, 'Ferrous Pay')).toBe('Help me prepare my answer to this question.');
  });
});
