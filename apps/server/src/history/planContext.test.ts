import { describe, expect, it } from 'vitest';
import { itemView, PLAN_BODY } from '../coach/testing.ts';
import { NO_PLAN, planContextOf } from './planContext.ts';

const body = {
  ...PLAN_BODY,
  weeks: PLAN_BODY.weeks.map((w, i) =>
    i === 0 ? { ...w, items: [itemView('i1', { title: 'Write stories', status: 'done', doneBy: 'you' }), itemView('i2', { title: 'Incident drill', status: 'done', doneBy: 'session', session: 's1' })] }
    : i === 1 ? { ...w, items: [itemView('i3', { title: 'Design mock', status: 'done', doneBy: 'session', session: 's1' })] } : w),
};

describe('planContextOf', () => {
  it('spans the plan from its start for its number of weeks', () => {
    expect(planContextOf(body).span).toEqual({ start: '2026-12-21', weeks: 3 });
  });

  it('puts the start day in week 1 and leaves days outside the plan out', () => {
    const plan = planContextOf(body);
    expect(plan.weekOf('2026-12-21')).toBe(1);
    expect(plan.weekOf('2026-12-27')).toBe(1);
    expect(plan.weekOf('2026-12-28')).toBe(2);
    expect(plan.weekOf('2027-01-10')).toBe(3);
    expect(plan.weekOf('2027-01-11')).toBeNull();
    expect(plan.weekOf('2026-12-20')).toBeNull();
  });

  it('counts weeks from a start that is not a Monday', () => {
    const plan = planContextOf({ ...body, start: '2026-12-23' });
    expect(plan.weekOf('2026-12-29')).toBe(1);
    expect(plan.weekOf('2026-12-30')).toBe(2);
  });

  it('names the items a session marked done, and none for hand marks', () => {
    const plan = planContextOf(body);
    expect(plan.itemsOf('s1')).toEqual([{ id: 'i2', title: 'Incident drill' }, { id: 'i3', title: 'Design mock' }]);
    expect(plan.itemsOf('s2')).toEqual([]);
  });

  it('is no plan without a body', () => {
    expect(planContextOf(null)).toBe(NO_PLAN);
    expect(NO_PLAN.weekOf('2026-12-21')).toBeNull();
  });
});
