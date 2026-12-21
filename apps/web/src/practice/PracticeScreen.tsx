import type { PracticeSetup, Question } from '@interview-prep/shared';
import type { Result } from '../api/request.ts';
import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { dataOf, useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { Tabs } from '../ui/Tabs.tsx';
import { getCollections, getPersonas, getQuestion, getScale, getTaxonomy } from './api.ts';
import { SetupForm } from './SetupForm.tsx';
import type { SetupOptions } from './setupForm.ts';

const TABS = [
  { id: 'pick', label: "Coach's pick" },
  { id: 'all', label: 'All options' },
];

function CoachsPick({ onSeeAll }: { onSeeAll: () => void }) {
  return (
    <div className="card card-muted">
      <p>Recommendations from your coach arrive in M4, once your prep plan exists.</p>
      <p className="badge">Coming in M4</p>
      <div className="actions">
        <button type="button" className="button" onClick={onSeeAll}>See all options</button>
      </div>
    </div>
  );
}

/** Loads what the form offers, plus the question or setup it is prefilled from (D-076). */
function AllOptions() {
  const questionId = useSearchParams()[0].get('question') ?? '';
  const earlier = (useLocation().state as { setup?: PracticeSetup } | null)?.setup;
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
  if (!t || !s || !p || !c || prefill.state.kind === 'loading') return <p className="hint">Loading the options…</p>;
  const options: SetupOptions = { taxonomy: t, scale: s, personas: p.personas, collections: c.collections };
  return <SetupForm options={options} prefill={{ question: dataOf(prefill.state), setup: earlier }} />;
}

/** Practice (wireframe `setup`): Coach's pick (M4) and All options (FR-001). */
export function PracticeScreen() {
  useDocumentTitle('Practice');
  const [tab, setTab] = useState('all');
  return (
    <section className="screen" aria-labelledby="screen-title">
      <h1 id="screen-title">Practice</h1>
      <Tabs label="Practice" idPrefix="practice" tabs={TABS} selected={tab} onSelect={setTab} />
      <div role="tabpanel" id={`practice-panel-${tab}`} aria-labelledby={`practice-tab-${tab}`}>
        {tab === 'pick' ? <CoachsPick onSeeAll={() => setTab('all')} /> : <AllOptions />}
      </div>
    </section>
  );
}
