import { type ReadinessView, type RoleSummary, type Stage, STAGE_LABELS, STAGES } from '@interview-prep/shared';
import { Link } from 'react-router';
import { ReadinessLabel } from '../ui/ReadinessLabel.tsx';
import { levelLine, nextLine } from './format.ts';

export const DRAG_TYPE = 'text/plain';

/** One role on the board: link, level line, next date, readiness (013), lesson and a stage select (FR-008, FR-009). */
export function RoleCard({ role, readiness, onMove }: { role: RoleSummary; readiness?: ReadinessView | undefined; onMove: (role: RoleSummary, stage: Stage) => void }) {
  const level = levelLine(role);
  const closed = role.stage === 'closed';
  return (
    <li
      className={closed ? 'role-card role-card-closed' : 'role-card'}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(DRAG_TYPE, role.slug);
        e.dataTransfer.effectAllowed = 'move';
      }}
    >
      <Link to={`/roles/${encodeURIComponent(role.slug)}`} className="role-card-company">{role.company}</Link>
      <span>{role.title}</span>
      {level && <span className="hint">{level}</span>}
      {role.next && <span className="hint">{nextLine(role.next)}</span>}
      {readiness && <ReadinessLabel readiness={readiness} />}
      {closed && role.lesson && <span className="hint">{`Lesson: ${role.lesson}`}</span>}
      <select className="input select role-card-stage" aria-label={`Stage for ${role.company}`} value={role.stage} onChange={(e) => onMove(role, e.target.value as Stage)}>
        {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
      </select>
    </li>
  );
}
