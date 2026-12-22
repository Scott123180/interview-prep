import type { RoleDetail } from '@interview-prep/shared';
import { RecentSessions } from './RecentSessions.tsx';
import { RoundsCard } from './RoundsCard.tsx';
import { ThemesCard } from './ThemesCard.tsx';

/** The Prep tab (wireframe `role` notes 4 and 7): themes, upcoming rounds, recent sessions; readiness in M4 (D-156). */
export function PrepPanel({ detail, onUpdate }: { detail: RoleDetail; onUpdate: (detail: RoleDetail) => void }) {
  return (
    <div className="role-overview">
      <ThemesCard detail={detail} onUpdate={onUpdate} />
      <RoundsCard detail={detail} />
      <RecentSessions slug={detail.role.slug} />
      <section className="card card-muted" aria-labelledby="readiness-title">
        <h2 id="readiness-title">Readiness</h2>
        <p>Readiness by round arrives with your prep plan in M4.</p>
        <p className="badge">Coming in M4</p>
      </section>
    </div>
  );
}
