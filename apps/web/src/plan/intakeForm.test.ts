import { describe, expect, it } from 'vitest';
import { emptyIntake, fromSaved, stepErrors, stepOfField, toInput } from './intakeForm.ts';

describe('intake form', () => {
  it('starts with 4 weeks, 5 hours, Mon Wed Thu Sat and nothing chosen', () => {
    expect(emptyIntake()).toMatchObject({ tracks: [], horizon: 'weeks', weeks: '4', weeklyHours: '5', days: ['mon', 'wed', 'thu', 'sat'], roles: [], selfRatings: {} });
  });

  it('checks the direction step: a direction, a level per direction and a horizon', () => {
    expect(stepErrors(0, emptyIntake())).toEqual({ tracks: 'Pick at least one direction.' });
    const v = { ...emptyIntake(), tracks: ['em' as const, 'ic' as const], targetLevels: { em: 'senior_em', ic: '' }, weeks: '13' };
    expect(stepErrors(0, v)).toEqual({ 'targetLevels.ic': 'Pick a target level for this direction.', weeks: 'Use 1 to 12 weeks.' });
    expect(stepErrors(0, { ...v, targetLevels: { em: 'senior_em', ic: 'staff' }, horizon: 'until', until: '' })).toEqual({ until: 'Pick an end date.' });
  });

  it('checks the about-you step: hours and at least one day', () => {
    expect(stepErrors(1, { ...emptyIntake(), weeklyHours: '0', days: [] })).toEqual({ weeklyHours: 'Use 1 to 40 hours a week.', days: 'Pick at least one day.' });
    expect(stepErrors(1, { ...emptyIntake(), weeklyHours: '4.5' })).toEqual({});
  });

  it('sends only the chosen tracks, the chosen horizon and non-blank answers', () => {
    const v = { ...emptyIntake(), tracks: ['em' as const], targetLevels: { em: 'senior_em', ic: 'staff' }, weeklyHours: '4.5', currentRole: '  ', selfRatings: { behavioral: 4 }, roles: ['n'] };
    expect(toInput(v)).toEqual({ tracks: ['em'], targetLevels: { em: 'senior_em' }, weeks: 4, weeklyHours: 4.5, days: ['mon', 'wed', 'thu', 'sat'], roles: ['n'], selfRatings: { behavioral: 4 } });
    expect(toInput({ ...v, horizon: 'until', until: '2027-02-01', notes: 'Led two teams.' })).toMatchObject({ until: '2027-02-01', notes: 'Led two teams.' });
    expect(toInput({ ...v, horizon: 'until', until: '2027-02-01' })).not.toHaveProperty('weeks');
  });

  it('prefills from the saved intake, leaving out roles no longer active', () => {
    const saved = { tracks: ['ic' as const], targetLevels: { ic: 'staff' }, until: '2027-02-01', weeklyHours: 8, days: ['tue' as const], roles: ['gone', 'n'], selfRatings: { coding: 2 }, notes: 'x' };
    const { values, leftOut } = fromSaved(saved, ['n']);
    expect(values).toMatchObject({ tracks: ['ic'], targetLevels: { em: '', ic: 'staff' }, horizon: 'until', until: '2027-02-01', weeks: '4', weeklyHours: '8', days: ['tue'], roles: ['n'], selfRatings: { coding: 2 }, notes: 'x' });
    expect(leftOut).toBe(true);
  });

  it('knows the step of a server field', () => {
    expect([stepOfField('targetLevels.em'), stepOfField('days'), stepOfField('selfRatings'), stepOfField('form')]).toEqual([0, 1, 2, 3]);
  });
});
