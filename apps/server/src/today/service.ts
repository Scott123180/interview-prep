import type { HistoryQuery, TodayView } from '@interview-prep/shared';
import type { HistoryService } from '../history/index.ts';
import type { Inbox } from '../inbox/index.ts';
import { activeRoleRounds } from '../picks/index.ts';
import type { PlanService } from '../plan/index.ts';
import type { RoleService } from '../roles/index.ts';
import { todayView } from './view.ts';

export interface TodayServiceOptions {
  plans: Pick<PlanService, 'view'>;
  roles: Pick<RoleService, 'list' | 'get'>;
  history: Pick<HistoryService, 'list'>;
  inbox: Pick<Inbox, 'view'>;
  /** The coach's newest check-in (015); without it no check-in is due. */
  coach?: { lastCheckIn(): Promise<string | null> };
}

/** Today (specs/013-today-and-picks): reads the other modules' public views; owns no file. */
export function createTodayService(options: TodayServiceOptions) {
  const { plans, roles, history, inbox } = options;
  async function view(): Promise<TodayView> {
    const planView = await plans.view();
    const [list, rounds, sessions, items, lastCheckIn] = await Promise.all([roles.list(), activeRoleRounds(roles), history.list({} as HistoryQuery), inbox.view(), options.coach?.lastCheckIn() ?? null]);
    return todayView({
      library: planView.library, today: planView.today, plan: planView.plan, roles: list.roles, rounds, sessions: sessions.sessions,
      inboxNew: items.items.filter((i) => i.status === 'new').length, lastCheckIn: options.coach ? lastCheckIn : undefined,
    });
  }
  return { view };
}

export type TodayService = ReturnType<typeof createTodayService>;
