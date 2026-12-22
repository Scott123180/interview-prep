import { describe, expect, it } from 'vitest';
import { CatchUpViewSchema, CoachPreviewSchema, ReplanApplySchema, ReplanInputSchema, ReplanPreviewSchema } from './replan.ts';
import { ScheduleViewSchema } from './schedule.ts';

const schedule = {
  state: 'behind', label: 'Behind', headline: '3 items behind (2.5 h).', reasons: ['3 items missed (2.5 h) over 2 weeks.'],
  missed: { items: 3, minutes: 150, weeks: 2 },
  rounds: [{ layer: 'kestrel', layerName: 'Kestrel Health', name: 'Recruiter screen', date: '2026-12-23', days: 1, openItems: 1, openMinutes: 30, minutesLeft: 75, missedItems: 0, atRisk: false }],
};
const preview = {
  option: 'trim', label: 'Trim to essentials', summary: 'Keep 1 must-do item, drop 1 lower-impact one. Still 5 h/week.', basis: '0123456789abcdef', input: { option: 'trim' },
  changes: [{ kind: 'drop', id: 'i5', title: 'Read the blog', layerName: 'Kestrel Health', fromWeek: 1, toWeek: null, reason: 'research can wait' }],
  weeks: [{ number: 2, plannedBefore: 330, plannedAfter: 300, availableBefore: 300, availableAfter: 300 }],
  readiness: [{ layerName: 'Foundation', round: null, categoryName: 'Behavioral', label: 'almost', minutesBefore: 60, minutesAfter: 30 }],
  warnings: [],
};

describe('re-plan API objects', () => {
  it('parses a schedule, a preview and a catch-up view', () => {
    expect(ScheduleViewSchema.parse(schedule).state).toBe('behind');
    expect(ReplanPreviewSchema.parse(preview).changes[0]?.kind).toBe('drop');
    const view = {
      library: true, hasPlan: true, today: '2026-12-22', schedule, week: null, ended: false, weeksLeft: 3, roles: [{ id: 'kestrel', name: 'Kestrel Health' }],
      options: [{ id: 'trim', label: 'Trim to essentials', summary: preview.summary, recommended: true, available: true, note: null, input: { option: 'trim' }, preview }],
      rebuild: { planner: { provider: 'fake', model: 'x', effort: 'high' }, proposal: null },
    };
    expect(CatchUpViewSchema.parse(view).options[0]?.recommended).toBe(true);
  });

  it('checks the re-plan inputs with field paths', () => {
    expect(ReplanInputSchema.parse({ option: 'add-time', extraHours: 2.5, weeks: 2 }).extraHours).toBe(2.5);
    expect(ReplanInputSchema.safeParse({ option: 'add-time', extraHours: 2.3 }).error?.issues[0]?.path).toEqual(['extraHours']);
    expect(ReplanInputSchema.safeParse({ option: 'add-time', extraHours: 21 }).error?.issues[0]?.path).toEqual(['extraHours']);
    expect(ReplanInputSchema.safeParse({ option: 'add-time', weeks: 0 }).error?.issues[0]?.path).toEqual(['weeks']);
    expect(ReplanInputSchema.safeParse({ option: 'magic' }).error?.issues[0]?.path).toEqual(['option']);
  });

  it('needs the preview basis to apply', () => {
    expect(ReplanApplySchema.safeParse({ option: 'trim' }).error?.issues[0]?.path).toEqual(['basis']);
    expect(ReplanApplySchema.parse({ option: 'trim', basis: '0123456789abcdef' }).basis).toBe('0123456789abcdef');
  });
});

describe('coach preview (015)', () => {
  it('is a preview without the option and its input', () => {
    const { option: _o, input: _i, ...rest } = preview;
    expect(CoachPreviewSchema.parse(rest).basis).toBe('0123456789abcdef');
  });
});
