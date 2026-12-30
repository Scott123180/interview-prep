import { LATER_TYPES, localDay, type RoleDetail, roundTypes, type TaxonomyWithCounts, upcomingRounds } from '@interview-prep/shared';
import { Link } from 'react-router';
import { dataOf, useApi } from '../api/useApi.ts';
import { getTaxonomy } from './api.ts';
import { shortDate } from './format.ts';

/** The type a round names: the first one, with its milestone when it cannot be practiced yet. */
function typeLabel(name: string, taxonomy: TaxonomyWithCounts | undefined): string {
  if (!taxonomy) return '';
  const first = roundTypes(name, taxonomy.categories, LATER_TYPES)[0];
  if (!first) return 'Type not known';
  return first.later ? `${first.name} · coming in ${first.later}` : first.name;
}

const practiceLink = (slug: string, round?: string) => `/practice?${new URLSearchParams(round ? { role: slug, round } : { role: slug }).toString()}`;

/** Upcoming rounds, each with "Practice this round" (FR-023). */
export function RoundsCard({ detail }: { detail: RoleDetail }) {
  const taxonomy = dataOf(useApi(getTaxonomy).state);
  const { role } = detail;
  const rounds = upcomingRounds(role.rounds, localDay());
  return (
    <section className="card" aria-labelledby="rounds-title">
      <h2 id="rounds-title">Upcoming rounds</h2>
      {rounds.length === 0 ? <p className="hint">No upcoming rounds.</p> : (
        <ul className="plain-list prep-rounds">
          {rounds.map((r) => (
            <li key={r.name}>
              <span><b>{r.date ? shortDate(r.date) : 'No date'}</b> {r.name}</span>
              <span className="hint">{typeLabel(r.name, taxonomy)}</span>
              <Link to={practiceLink(role.slug, r.name)} aria-label={`Practice this round: ${r.name}`}>Practice this round</Link>
            </li>
          ))}
        </ul>
      )}
      <div className="actions">
        <Link className="button" to={practiceLink(role.slug)}>{`Practice for ${role.company}`}</Link>
        {rounds.length > 0 && <Link className="button" to={`/practice?${new URLSearchParams({ role: role.slug, type: 'full-loop' }).toString()}`}>Practice the full loop</Link>}
      </div>
    </section>
  );
}
