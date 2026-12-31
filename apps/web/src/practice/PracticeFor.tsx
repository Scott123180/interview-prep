import { localDay, type RoleDetail, type RoleSummary, upcomingRounds } from '@interview-prep/shared';
import { Link } from 'react-router';
import { ChoiceGroup } from '../ui/ChoiceGroup.tsx';
import type { RoleNotes } from './rolePrefill.ts';
import type { Chosen } from './setupForm.ts';

export const GENERAL = 'general';

/** A role to practice for: active (not archived, not closed), by company (FR-001). */
export const activeRoles = (roles: readonly RoleSummary[]) =>
  roles.filter((r) => !r.archived && r.stage !== 'closed').sort((a, b) => a.company.localeCompare(b.company));

const roleLabel = (r: RoleSummary) => `${r.company} · ${r.level?.name ?? r.title}`;
const dayLabel = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export const nextRound = (detail: RoleDetail) => upcomingRounds(detail.role.rounds, localDay())[0]?.name;

function RoundSelect({ detail, round, onRound }: { detail: RoleDetail; round: string | undefined; onRound: (round: string | undefined) => void }) {
  const rounds = upcomingRounds(detail.role.rounds, localDay());
  return (
    <div className="field">
      <label htmlFor="practice-round">Round</label>
      <select id="practice-round" className="input" value={round ?? ''} onChange={(e) => onRound(e.target.value || undefined)}>
        <option value="">No specific round</option>
        {rounds.map((r) => <option key={r.name} value={r.name}>{r.date ? `${r.name} · ${dayLabel(r.date)}` : r.name}</option>)}
      </select>
    </div>
  );
}

function Notes({ detail, notes }: { detail: RoleDetail; notes: RoleNotes }) {
  const page = <Link to={`/roles/${encodeURIComponent(detail.role.slug)}`}>role page</Link>;
  return (
    <>
      {notes.level === 'suggested' && <p className="hint">Suggested level, not confirmed. Confirm it on the {page}.</p>}
      {notes.level === 'none' && <p className="hint">No level set for this role yet. Set it on the {page}.</p>}
      {notes.laterType && <p className="hint">{`${notes.laterType.name} rounds arrive in ${notes.laterType.later}, so the type was not changed.`}</p>}
    </>
  );
}

interface PracticeForProps {
  roles: readonly RoleSummary[];
  chosen: Chosen | null;
  loading: boolean;
  onRole: (slug: string) => void;
  onRound: (round: string | undefined) => void;
  /** A full loop runs every upcoming round, so no round is chosen (023). */
  hideRound?: boolean;
}

/** "Practice for": General or one of the active roles, then the round (contracts/ui.md). */
export function PracticeFor({ roles, chosen, loading, onRole, onRound, hideRound = false }: PracticeForProps) {
  const choices = [{ value: GENERAL, label: 'General' }, ...activeRoles(roles).map((r) => ({ value: r.slug, label: roleLabel(r) }))];
  return (
    <div className="practice-for">
      <ChoiceGroup legend="Practice for" name="practice-for" value={chosen?.detail.role.slug ?? GENERAL} choices={choices} onChange={onRole} hint={loading ? 'Loading the role…' : undefined} />
      {chosen && (
        <>
          {!hideRound && <RoundSelect detail={chosen.detail} round={chosen.round} onRound={onRound} />}
          <Notes detail={chosen.detail} notes={chosen.notes} />
        </>
      )}
    </div>
  );
}
