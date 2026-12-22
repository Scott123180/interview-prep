import { describe, expect, it } from 'vitest';
import { localDay, roundPersona, roundType, roundTypes, upcomingRounds } from './practiceForRole.ts';

const categories = [
  { id: 'behavioral', name: 'Behavioral', rounds: ['values', 'culture'] },
  { id: 'people-management', name: 'People management', rounds: ['management'] },
  { id: 'system-design', name: 'System design', rounds: ['design'] },
  { id: 'open-ended', name: 'Open-ended', rounds: ['recruiter', 'screen'] },
];
const later = { 'system-design': 'M7' };

describe('roundTypes', () => {
  it('lists the types a round names, earliest in the name first, with their milestone when not available', () => {
    expect(roundTypes('Design deep dive, then values', categories, later)).toEqual([
      { id: 'system-design', name: 'System design', later: 'M7' },
      { id: 'behavioral', name: 'Behavioral' },
    ]);
  });
});

describe('roundType', () => {
  it('picks the earliest available type named by the round', () => {
    expect(roundType('Onsite: behavioral (values), people management', categories, later)?.id).toBe('behavioral');
    expect(roundType('System design: data platform, culture', categories, later)?.id).toBe('behavioral');
    expect(roundType('Recruiter screen', categories, later)?.id).toBe('open-ended');
  });

  it('matches the id with hyphens as spaces and nothing for an unknown round', () => {
    expect(roundType('people-management loop', categories, later)?.id).toBe('people-management');
    expect(roundType('Hiring manager', categories, later)).toBeNull();
  });
});

describe('roundPersona', () => {
  const personas = [
    { id: 'hiring-manager', name: 'Hiring manager', rounds: ['manager'] },
    { id: 'friendly-recruiter', name: 'Friendly recruiter', rounds: ['recruiter'] },
  ];

  it('picks the persona named earliest in the round, or none', () => {
    expect(roundPersona('Recruiter screen with the hiring manager', personas)).toBe('friendly-recruiter');
    expect(roundPersona('Hiring manager', personas)).toBe('hiring-manager');
    expect(roundPersona('Coding', personas)).toBeNull();
  });
});

describe('upcomingRounds', () => {
  it('keeps rounds not done from today on or undated, dated ones first by date', () => {
    const rounds = [
      { name: 'Undated', date: null, done: false },
      { name: 'Onsite', date: '2027-01-14', done: false },
      { name: 'Past', date: '2026-12-01', done: false },
      { name: 'Done', date: '2027-01-02', done: true },
      { name: 'Screen', date: '2026-12-21', done: false },
    ];
    expect(upcomingRounds(rounds, '2026-12-21').map((r) => r.name)).toEqual(['Screen', 'Onsite', 'Undated']);
  });
});

describe('localDay', () => {
  it('is the local calendar day, zero-padded', () => {
    expect(localDay(new Date(2027, 0, 4, 23, 30))).toBe('2027-01-04');
  });
});
