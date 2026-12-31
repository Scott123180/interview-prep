import { localDay, type PickView, type PracticeSetup, type Question, upcomingRounds } from '@interview-prep/shared';
import type { Result } from '../api/request.ts';
import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { dataOf, useApi } from '../api/useApi.ts';
import { PickCards, usePicks } from '../picks/index.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { SolveProblems } from '../solo/index.ts';
import { Tabs } from '../ui/Tabs.tsx';
import { getCollections, getPersonas, getQuestion, getRole, getRoles, getScale, getTaxonomy } from './api.ts';
import { activeRoles } from './PracticeFor.tsx';
import { SetupForm } from './SetupForm.tsx';
import type { Prefill, SetupOptions } from './setupForm.ts';

const TABS = [
  { id: 'pick', label: "Coach's pick" },
  { id: 'all', label: 'All options' },
  { id: 'solve', label: 'Solve problems' },
];

/** Address keys that prefill All options (a plan link, a pick's Start, `tab=all`). */
const PREFILL_KEYS = ['question', 'type', 'role'] as const;

type RolePrefill = NonNullable<Prefill['role']>;

/**
 * The role to start with: `?role=&round=` or the earlier setup's role. An unknown, archived or
 * closed role means General; an unknown round means none; no round asked means the next one (FR-007).
 */
async function loadRolePrefill(slug: string, round: string | null): Promise<Result<RolePrefill | undefined>> {
  const none = { ok: true as const, data: undefined };
  if (!slug) return none;
  const result = await getRole(slug);
  if (!result.ok || result.data.role.archived || result.data.role.stage === 'closed') return none;
  const rounds = upcomingRounds(result.data.role.rounds, localDay()).map((r) => r.name);
  const chosen = round === null ? rounds[0] : rounds.find((name) => name === round);
  return { ok: true, data: { detail: result.data, round: chosen } };
}

/** Loads what the form offers, plus the question, setup or role it is prefilled from (D-076, 011). */
function AllOptions() {
  const [params] = useSearchParams();
  const questionId = params.get('question') ?? '';
  const type = params.get('type') ?? undefined;
  const earlier = (useLocation().state as { setup?: PracticeSetup } | null)?.setup;
  const roleSlug = params.get('role') ?? earlier?.role?.slug ?? '';
  const roundParam = params.get('role') ? params.get('round') : (earlier?.role?.round ?? (earlier ? '' : null));
  const roles = useApi(getRoles);
  const rolePrefill = useApi(() => loadRolePrefill(roleSlug, roundParam), `${roleSlug}|${roundParam}`);
  const taxonomy = useApi(getTaxonomy);
  const scale = useApi(getScale);
  const personas = useApi(getPersonas);
  const collections = useApi(getCollections);
  const prefill = useApi(async (): Promise<Result<Question | undefined>> => (questionId ? getQuestion(questionId) : { ok: true, data: undefined }), questionId);
  // A prefill question that is gone (an old link) only loses the prefill; the form still opens.
  const states = [taxonomy.state, scale.state, personas.state, collections.state];
  const failed = states.find((s) => s.kind === 'error');
  if (failed?.kind === 'error') return <p role="alert" className="status status-error">{failed.error.message}</p>;
  const [t, s, p, c] = [dataOf(taxonomy.state), dataOf(scale.state), dataOf(personas.state), dataOf(collections.state)];
  if (!t || !s || !p || !c || [prefill, roles, rolePrefill].some((x) => x.state.kind === 'loading')) return <p className="hint">Loading the options…</p>;
  const options: SetupOptions = { taxonomy: t, scale: s, personas: p.personas, collections: c.collections };
  // Roles that cannot be read only leave "General": practice itself never waits on them.
  const roleList = activeRoles(dataOf(roles.state)?.roles ?? []);
  return <SetupForm options={options} roles={roleList} prefill={{ question: dataOf(prefill.state), setup: earlier, role: dataOf(rolePrefill.state), type }} />;
}

function CoachsPick({ picks, onSeeAll }: { picks: ReturnType<typeof usePicks>; onSeeAll: (top: PickView | null) => void }) {
  if (picks.state.kind === 'error') return <p role="alert" className="status status-error">{picks.state.error.message}</p>;
  if (picks.state.kind === 'loading') return <p className="hint">Loading the coach’s pick…</p>;
  return <PickCards view={picks.state.data} busy={picks.busy} onRetry={picks.retry} onSeeAll={onSeeAll} />;
}

/**
 * Practice (wireframe `setup`): Coach's pick and All options (FR-022, FR-023). A prefill in the
 * address or an earlier setup opens All options; otherwise Coach's pick when a plan exists (research R7).
 */
export function PracticeScreen() {
  useDocumentTitle('Practice');
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const earlier = (location.state as { setup?: PracticeSetup } | null)?.setup;
  const prefilled = params.get('tab') === 'all' || PREFILL_KEYS.some((k) => params.has(k)) || earlier !== undefined;
  // `?tab=solve` (with `pattern=`) opens Solve problems (036, FR-020).
  const asked = params.get('tab') === 'solve' ? 'solve' : prefilled ? 'all' : null;
  const [chosen, setChosen] = useState<string | null>(asked);
  // A new address on this screen (a pick's Start, See all options) picks the tab again.
  const [seenKey, setSeenKey] = useState(location.key);
  if (seenKey !== location.key) {
    setSeenKey(location.key);
    setChosen(asked);
  }
  const picks = usePicks();
  const hasPlan = picks.state.kind === 'ok' && picks.state.data.hasPlan;
  const tab = chosen ?? (picks.state.kind === 'loading' ? null : hasPlan ? 'pick' : 'all');
  function seeAll(top: PickView | null) {
    if (top) setParams(top.practice);
    setChosen('all');
  }
  return (
    <section className="screen" aria-labelledby="screen-title">
      <h1 id="screen-title">Practice</h1>
      {tab === null ? <p className="hint">Loading the coach’s pick…</p> : (
        <>
          <Tabs label="Practice" idPrefix="practice" tabs={TABS} selected={tab} onSelect={setChosen} />
          <div role="tabpanel" id={`practice-panel-${tab}`} aria-labelledby={`practice-tab-${tab}`}>
            {tab === 'pick' ? <CoachsPick picks={picks} onSeeAll={seeAll} /> : tab === 'solve' ? <SolveProblems /> : <AllOptions />}
          </div>
        </>
      )}
    </section>
  );
}
