import { describe, expect, it } from 'vitest';
import { role } from './fixtures.ts';
import { clientErrors, emptyValues, fromRole, serverErrors, toInput, withoutBlankRows } from './roleForm.ts';

describe('toInput', () => {
  it('trims text, drops blank rows and sends the next date only when given', () => {
    const values = {
      ...emptyValues(),
      company: ' Acme ', title: 'EM', track: 'em' as const, nextDate: '2027-01-14', nextLabel: 'Onsite',
      rounds: [{ name: 'Screen', date: '', done: false }, { name: ' ', date: '', done: false }],
      contacts: [{ name: '', relation: '', email: '' }], links: [{ label: 'Posting', url: 'https://example.com' }],
    };
    expect(toInput(values)).toEqual({
      company: 'Acme', title: 'EM', track: 'em', levelName: '', stage: 'researching', applied: '', next: { date: '2027-01-14', label: 'Onsite' },
      rounds: [{ name: 'Screen', date: '', done: false }], contacts: [], links: [{ label: 'Posting', url: 'https://example.com' }],
      jobDescription: '', notes: '', lesson: '',
    });
    expect(toInput({ ...values, nextDate: '', nextLabel: '' }).next).toBeUndefined();
  });
});

describe('withoutBlankRows', () => {
  it('drops blank rows so row indices match the body sent', () => {
    const values = { ...emptyValues(), contacts: [{ name: '', relation: '', email: '' }, { name: 'Jo', relation: '', email: 'jo' }] };
    const cleaned = withoutBlankRows(values);
    expect(cleaned.contacts).toEqual([{ name: 'Jo', relation: '', email: 'jo' }]);
    expect(toInput(cleaned).contacts).toEqual(toInput(values).contacts);
  });
});

describe('fromRole', () => {
  it('fills the form from a role and round-trips the rows', () => {
    const r = role({ next: { date: '2027-01-14', label: 'Onsite' }, rounds: [{ name: 'Screen', date: null, done: true }], contacts: [{ name: 'J', relation: null, email: null }] });
    const values = fromRole(r);
    expect(values).toMatchObject({ company: 'Northwind Robotics', track: 'em', levelName: 'M2', nextDate: '2027-01-14', nextLabel: 'Onsite', rounds: [{ name: 'Screen', date: '', done: true }], contacts: [{ name: 'J', relation: '', email: '' }] });
  });
});

describe('errors', () => {
  it('requires company, title and track, and both parts of the next date', () => {
    expect(clientErrors(emptyValues())).toEqual({ company: 'Enter the company.', title: 'Enter the job title.', track: 'Choose EM or IC.' });
    expect(clientErrors({ ...emptyValues(), company: 'A', title: 'B', track: 'ic', nextDate: '2027-01-01' })).toEqual({ nextLabel: 'Say what happens on that date.' });
  });

  it('keys server field errors by their path', () => {
    expect(serverErrors([{ field: 'rounds.0.date', message: 'Use a date.' }, { field: 'next', message: 'x' }])).toEqual({ 'rounds.0.date': 'Use a date.', nextDate: 'x' });
  });
});
