import type { RoleDetail } from '@interview-prep/shared';
import { PlanForRole } from '../plan/index.ts';
import { RecentSessions } from './RecentSessions.tsx';
import { RoundsCard } from './RoundsCard.tsx';
import { ThemesCard } from './ThemesCard.tsx';

/** The Prep tab (wireframe `role` notes 4 and 7): themes, upcoming rounds, recent sessions, readiness and plan items (012). */
export function PrepPanel({ detail, onUpdate }: { detail: RoleDetail; onUpdate: (detail: RoleDetail) => void }) {
  return (
    <div className="role-overview">
      <ThemesCard detail={detail} onUpdate={onUpdate} />
      <RoundsCard detail={detail} />
      <RecentSessions slug={detail.role.slug} />
      <PlanForRole slug={detail.role.slug} company={detail.role.company} />
    </div>
  );
}
