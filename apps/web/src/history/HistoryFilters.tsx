import { COACH_CHATS_TYPE, HIRING_SIGNAL_LABELS, HIRING_SIGNALS, type HistoryOptions, type PlanSpan } from '@interview-prep/shared';
import { type FormEvent, useState } from 'react';
import { isFiltered, type QueryState } from './query.ts';

interface FiltersProps {
  query: QueryState;
  options: HistoryOptions;
  /** The plan's span (030); the Plan filter is offered only with one. */
  plan: PlanSpan | null;
  onChange: (next: QueryState) => void;
}

const GRADING = [
  { id: 'graded', name: 'Graded' },
  { id: 'not-graded', name: 'Not graded' },
  ...HIRING_SIGNALS.map((id) => ({ id, name: HIRING_SIGNAL_LABELS[id] })),
];

function Select({ label, all, value, options, onChange }: { label: string; all: string; value: string | undefined; options: readonly { id: string; name: string }[]; onChange: (value: string) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select className="input select" value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all}</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </label>
  );
}

/** Any, Counted for the plan, then one choice per plan week (FR-010). */
const planChoices = (plan: PlanSpan) => [
  { id: 'counted', name: 'Counted for the plan' },
  ...Array.from({ length: plan.weeks }, (_, i) => ({ id: String(i + 1), name: `Plan week ${i + 1}` })),
];

/** Search applies on submit, so typing adds nothing to the address (FR-011). */
function SearchBox({ value, onSearch }: { value: string; onSearch: (q: string) => void }) {
  const [text, setText] = useState(value);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(text.trim());
  };
  return (
    <form role="search" className="history-search" onSubmit={submit}>
      <input type="search" className="input search-input" aria-label="Search transcripts" placeholder="Search transcripts" value={text} onChange={(e) => setText(e.target.value)} />
      <button type="submit" className="button">Search</button>
    </form>
  );
}

/** Type (with "Coach chats", 030), subcategory, persona, role (011), grading, plan (030) and dates; each change replaces the address (FR-008). */
export function HistoryFilters({ query, options, plan, onChange }: FiltersProps) {
  const set = (key: keyof QueryState) => (value: string) => onChange({ ...query, [key]: value });
  const subcategories = options.subcategories.filter((s) => !query.type || s.type === query.type);
  const chatsOnly = query.type === COACH_CHATS_TYPE;
  const onType = (type: string) => {
    // Coach chats have no subcategory, persona, role or grading (FR-006).
    // Nor do they count for the plan, so "Counted for the plan" is cleared too.
    if (type === COACH_CHATS_TYPE) return onChange({ ...query, type, subcategory: '', persona: '', role: '', grading: '', plan: query.plan === 'counted' ? '' : query.plan });
    const keep = options.subcategories.some((s) => s.id === query.subcategory && (!type || s.type === type));
    onChange({ ...query, type, subcategory: keep ? query.subcategory : '' });
  };
  return (
    <div className="history-filters">
      <SearchBox key={query.q ?? ''} value={query.q ?? ''} onSearch={set('q')} />
      <div className="history-filter-row" role="group" aria-label="Filter sessions">
        <Select label="Type" all="All types" value={query.type} options={options.types} onChange={onType} />
        {!chatsOnly && (
          <>
            <Select label="Subcategory" all="All subcategories" value={query.subcategory} options={subcategories} onChange={set('subcategory')} />
            <Select label="Persona" all="All personas" value={query.persona} options={options.personas} onChange={set('persona')} />
            <Select label="Role" all="All roles" value={query.role} options={options.roles} onChange={set('role')} />
            <Select label="Grading" all="Any" value={query.grading} options={GRADING} onChange={set('grading')} />
          </>
        )}
        {plan && <Select label="Plan" all="Any" value={query.plan} options={planChoices(plan)} onChange={set('plan')} />}
        <label className="field"><span>From</span><input type="date" className="input" value={query.from ?? ''} onChange={(e) => set('from')(e.target.value)} /></label>
        <label className="field"><span>To</span><input type="date" className="input" value={query.to ?? ''} onChange={(e) => set('to')(e.target.value)} /></label>
        {isFiltered(query) && <button type="button" className="button-ghost" onClick={() => onChange({})}>Clear filters</button>}
      </div>
    </div>
  );
}
