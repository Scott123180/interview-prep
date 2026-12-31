import { LATER_TYPES, localDay, type LoopRequest, type PlannedRound, type PracticeSetup, roleLoopRounds, roundLength, standardLoopRounds, type Track } from '@interview-prep/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { personasFor, type Chosen, type SetupOptions, typeOptions } from './setupForm.ts';

/** Why the loop holds the rounds it holds (contracts/ui.md). */
export type LoopSource = { kind: 'role'; extra: number } | { kind: 'role-empty' } | { kind: 'standard' } | { kind: 'no-standard' };

export interface LoopPlan {
  rounds: PlannedRound[];
  source: LoopSource;
}

/** The track a level belongs to; the EM track when the level is unknown. */
export function trackOf(options: SetupOptions, level: string): Track {
  return options.scale.tracks.ic.levels.some((l) => l.id === level) ? 'ic' : 'em';
}

/** The loop for the role (its upcoming rounds) or for General (the track's standard loop, D-378). */
export function planLoop(options: SetupOptions, level: string, chosen: Chosen | null, today = localDay()): LoopPlan {
  const ctx = { categories: options.taxonomy.categories, personas: options.personas, later: LATER_TYPES, roleSlug: chosen?.detail.role.slug };
  if (chosen) {
    const own = roleLoopRounds(chosen.detail.role.rounds, today, ctx);
    if (own.rounds.length > 0) return { rounds: own.rounds, source: { kind: 'role', extra: own.extra } };
    return { rounds: standardLoopRounds(options.scale.tracks[chosen.detail.role.track].loop, ctx), source: { kind: 'role-empty' } };
  }
  const rounds = standardLoopRounds(options.scale.tracks[trackOf(options, level)].loop, ctx);
  return { rounds, source: rounds.length > 0 ? { kind: 'standard' } : { kind: 'no-standard' } };
}

/** The loop being planned; planned again when the role or the level's track changes. */
export function useLoopPlan(options: SetupOptions, level: string, chosen: Chosen | null) {
  const key = `${chosen?.detail.role.slug ?? ''}|${trackOf(options, level)}`;
  const [state, setState] = useState(() => ({ key, plan: planLoop(options, level, chosen) }));
  if (state.key !== key) setState({ key, plan: planLoop(options, level, chosen) });
  const plan = state.key === key ? state.plan : planLoop(options, level, chosen);
  const change = (index: number, round: Partial<PlannedRound>) =>
    setState((s) => ({ ...s, plan: { ...s.plan, rounds: s.plan.rounds.map((r, i) => (i === index ? { ...r, ...round } : r)) } }));
  return { plan, change };
}

/** The request Start loop sends: the included rounds and the choices that apply to every round. */
export function loopRequest(setup: PracticeSetup, rounds: readonly PlannedRound[]): LoopRequest {
  return {
    level: setup.level,
    length: setup.length,
    ...(setup.answerBy ? { answerBy: setup.answerBy } : {}),
    ...(setup.interviewerVoice !== undefined ? { interviewerVoice: setup.interviewerVoice } : {}),
    ...(setup.smallTalk ? { smallTalk: true } : {}),
    ...(setup.role ? { role: { slug: setup.role.slug } } : {}),
    rounds: rounds.filter((r) => r.type !== null).map((r) => ({ name: r.name, type: r.type!, persona: r.persona, ...(r.roleRound ? { roleRound: r.roleRound } : {}) })),
  };
}

const LEAVE_OUT = '';

function totalText(rounds: readonly PlannedRound[], length: PracticeSetup['length']): string {
  const included = rounds.filter((r) => r.type !== null);
  const count = included.length === 1 ? '1 round' : `${included.length} rounds`;
  const minutes = included.map((r) => roundLength(r.type!, length)).reduce((sum, l) => (l.kind === 'minutes' && sum !== null ? sum + l.minutes : null), 0 as number | null);
  if (minutes === null || included.length === 0) return count;
  const time = [Math.floor(minutes / 60) > 0 ? `${Math.floor(minutes / 60)} h` : '', minutes % 60 > 0 ? `${minutes % 60} min` : ''].filter(Boolean).join(' ');
  return `${count} · about ${time}`;
}

function SourceNote({ source, options, level, chosen }: { source: LoopSource; options: SetupOptions; level: string; chosen: Chosen | null }) {
  const track = options.scale.tracks[chosen ? chosen.detail.role.track : trackOf(options, level)].name;
  if (source.kind === 'role') return <p className="hint">{`${chosen!.detail.role.company}'s upcoming rounds, in order.`}{source.extra > 0 && ` Only the first 8 rounds are used (${source.extra} more).`}</p>;
  if (source.kind === 'role-empty') {
    const page = <Link to={`/roles/${encodeURIComponent(chosen!.detail.role.slug)}`}>role page</Link>;
    return <p className="hint">{`${chosen!.detail.role.company} has no upcoming rounds, so this is the standard loop for ${track}. Add rounds on the `}{page}.</p>;
  }
  if (source.kind === 'standard') return <p className="hint">{`The standard loop for ${track}.`}</p>;
  return <p className="notice-warning">{`Your scale has no standard loop for ${track}. Add loop: to scale.yaml, or practice for a role.`}</p>;
}

interface LoopRoundsProps {
  options: SetupOptions;
  setup: PracticeSetup;
  chosen: Chosen | null;
  plan: LoopPlan;
  onChange: (index: number, round: Partial<PlannedRound>) => void;
}

/** The Rounds section of the Full loop form (contracts/ui.md, FR-002 to FR-007). */
export function LoopRounds({ options, setup, chosen, plan, onChange }: LoopRoundsProps) {
  const types = typeOptions(options.taxonomy).filter((t) => !t.later && t.id !== 'full-loop');
  const interviewers = personasFor(options.personas, chosen?.detail.role.slug).filter((p) => p.kind === 'interviewer');
  return (
    <section className="loop-rounds" aria-labelledby="loop-rounds-title">
      <h2 id="loop-rounds-title">Rounds</h2>
      <SourceNote source={plan.source} options={options} level={setup.level} chosen={chosen} />
      <ol className="loop-round-list">
        {plan.rounds.map((round, i) => (
          <li key={`${i}-${round.name}`}>
            <fieldset className="loop-round">
              <legend>{`Round ${i + 1}: ${round.name}`}</legend>
              <div className="field">
                <label htmlFor={`loop-type-${i}`}>Type</label>
                <select id={`loop-type-${i}`} className="input" value={round.type ?? LEAVE_OUT} onChange={(e) => onChange(i, { type: e.target.value || null })}>
                  <option value={LEAVE_OUT}>Leave out</option>
                  {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor={`loop-persona-${i}`}>Interviewer</label>
                <select id={`loop-persona-${i}`} className="input" value={round.persona} disabled={round.type === null} onChange={(e) => onChange(i, { persona: e.target.value })}>
                  {interviewers.map((p) => <option key={p.id} value={p.id}>{p.role ? `${p.name} (from research)` : p.name}</option>)}
                </select>
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      {plan.rounds.length > 0 && <p className="hint" aria-live="polite">{totalText(plan.rounds, setup.length)}</p>}
    </section>
  );
}
