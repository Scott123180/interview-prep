import type { Competency, Story, StoryBankView } from '@interview-prep/shared';
import { Link, useLocation, useSearchParams } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { getBank } from './api.ts';
import { CoverageMatrix } from './CoverageMatrix.tsx';
import { filterParams, filtersOf, filterStories, type StoryFilters } from './filters.ts';
import { lastRehearsedText } from './format.ts';

function Filters({ bank, filters, onChange }: { bank: StoryBankView; filters: StoryFilters; onChange: (f: StoryFilters) => void }) {
  const set = (patch: Partial<StoryFilters>) => onChange({ ...filters, ...patch });
  return (
    <div role="search" aria-label="Filter stories" className="story-filters">
      <label className="field">Search stories<input className="input" type="search" value={filters.q} onChange={(e) => set({ q: e.target.value })} /></label>
      <label className="field">Competency
        <select className="input select" value={filters.competency} onChange={(e) => set({ competency: e.target.value })}>
          <option value="">All competencies</option>
          {bank.competencies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="field">Track
        <select className="input select" value={filters.track} onChange={(e) => set({ track: e.target.value as StoryFilters['track'] })}>
          <option value="">All</option><option value="em">EM</option><option value="ic">IC</option>
        </select>
      </label>
      <label className="field">Role
        <select className="input select" value={filters.role} onChange={(e) => set({ role: e.target.value })}>
          <option value="">All roles</option>
          {bank.roles.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}
        </select>
      </label>
    </div>
  );
}

function StoryRow({ story, names }: { story: Story; names: ReadonlyMap<string, string> }) {
  return (
    <li className="story-row">
      <Link to={`/story-bank/${encodeURIComponent(story.slug)}`} className="story-title">{story.title}</Link>
      {story.draft && <span className="tag tag-warning">Draft</span>}
      <p className="hint">{story.competencies.map((c) => names.get(c) ?? c).join(', ') || 'No competencies yet'}</p>
      <p className="hint">{`Last rehearsed: ${lastRehearsedText(story.lastRehearsed)} · ${story.strength === null ? 'Strength not rated' : `Strength ${story.strength}/5`}`}</p>
    </li>
  );
}

function Bank({ bank, filters, onChange }: { bank: StoryBankView; filters: StoryFilters; onChange: (f: StoryFilters) => void }) {
  if (!bank.library) return <p className="hint">Choose a library folder in Settings to keep your stories. <Link to="/settings">Open Settings</Link></p>;
  const shown = filterStories(bank.stories, filters);
  const names = new Map(bank.competencies.map((c: Competency) => [c.id, c.name]));
  return (
    <>
      {bank.issues.length > 0 && (
        <div className="notice-warning">
          <p>Some story files could not be read:</p>
          <ul className="issue-list">{bank.issues.map((i) => <li key={i.file}>{`${i.file}: ${i.field}: ${i.message}`}</li>)}</ul>
        </div>
      )}
      <Filters bank={bank} filters={filters} onChange={onChange} />
      <CoverageMatrix stories={shown} all={bank.stories} competencies={bank.competencies} />
      <section aria-labelledby="stories-title">
        <h2 id="stories-title">Stories</h2>
        {bank.stories.length === 0 && <p className="hint">No stories yet. Write your first one, or press Save as story on a feedback report.</p>}
        {bank.stories.length > 0 && shown.length === 0 && <p className="hint">No story matches these filters.</p>}
        <ul className="plain-list story-list" aria-label="Stories">{shown.map((s) => <StoryRow key={s.slug} story={s} names={names} />)}</ul>
      </section>
    </>
  );
}

/** Story bank (wireframe `story-bank`): filters, the coverage matrix and the stories (FR-010–FR-014). */
export function StoryBankScreen() {
  useDocumentTitle('Story bank');
  const [params, setParams] = useSearchParams();
  const passed = (useLocation().state as { status?: string } | null)?.status ?? '';
  const { state } = useApi(getBank);
  const bank = state.kind === 'ok' ? state.data : undefined;
  const count = bank?.stories.length ?? 0;
  return (
    <section className="screen" aria-labelledby="screen-title">
      <div className="screen-header">
        <div>
          <h1 id="screen-title">Story bank</h1>
          {bank && <p className="hint">{`${count} ${count === 1 ? 'story' : 'stories'}`}</p>}
        </div>
        {bank?.library && <Link to="/story-bank/new" className="button-primary">New story</Link>}
      </div>
      <p role="status" className="status">{passed}</p>
      {state.kind === 'loading' && <p className="hint">Loading your stories…</p>}
      {state.kind === 'error' && <p role="alert" className="status status-error">{state.error.message}</p>}
      {bank && <Bank bank={bank} filters={filtersOf(params)} onChange={(f) => setParams(filterParams(f), { replace: true })} />}
    </section>
  );
}
