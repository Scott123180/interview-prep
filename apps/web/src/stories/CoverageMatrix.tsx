import { type Competency, coverageOf, type Story, storyFit } from '@interview-prep/shared';
import { Link } from 'react-router';

const storyPath = (slug: string) => `/story-bank/${encodeURIComponent(slug)}`;

function Header({ c }: { c: Competency }) {
  return (
    <th scope="col">
      {c.name}
      {c.companies.length > 0 && <span className="matrix-company">{c.companies.join(', ')}</span>}
    </th>
  );
}

function Cell({ story, competency }: { story: Story; competency: string }) {
  const fit = storyFit(story, competency);
  if (!fit) return <td />;
  return (
    <td className={`matrix-cell matrix-${fit}`}>
      <span aria-hidden="true">{fit === 'strong' ? '●' : '○'}</span>
      <span className="visually-hidden">{fit === 'strong' ? 'strong fit' : 'partial fit'}</span>
    </td>
  );
}

function Summary({ all, competencies }: { all: readonly Story[]; competencies: readonly Competency[] }) {
  const { gaps, weak } = coverageOf(all, competencies);
  if (gaps.length === 0 && weak.length === 0) return <p className="hint">Every competency has a strong story.</p>;
  return (
    <div className="coverage-summary">
      {gaps.length > 0 && <p><strong>Missing:</strong> {gaps.map((c) => `No story for ${c.name}`).join(', ')}</p>}
      {weak.length > 0 && <p><strong>Weak:</strong> {`only partial stories for ${weak.map((c) => c.name).join(', ')}`}</p>}
      <p><Link to="/coach">Ask the coach for prompts</Link></p>
    </div>
  );
}

/** Stories by competency (FR-010–FR-013): rows are the shown stories, gaps and weak spots come from the whole bank. */
export function CoverageMatrix({ stories, all, competencies }: { stories: readonly Story[]; all: readonly Story[]; competencies: readonly Competency[] }) {
  const counts = coverageOf(stories, competencies).columns;
  return (
    <section className="card coverage" aria-labelledby="coverage-title">
      <h2 id="coverage-title">Coverage</h2>
      <div className="table-wrap">
        <table className="matrix">
          <caption className="visually-hidden">Stories by competency</caption>
          <thead>
            <tr>
              <th scope="col">Story</th>
              {competencies.map((c) => <Header key={c.id} c={c} />)}
            </tr>
          </thead>
          <tbody>
            {stories.map((s) => (
              <tr key={s.slug}>
                <th scope="row"><Link to={storyPath(s.slug)}>{s.title}</Link></th>
                {competencies.map((c) => <Cell key={c.id} story={s} competency={c.id} />)}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Coverage</th>
              {counts.map((col) => <td key={col.competency.id} className={`matrix-count matrix-${col.state}`}>{col.count}</td>)}
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="hint"><span aria-hidden="true">●</span> strong fit · <span aria-hidden="true">○</span> partial fit (missing a part, a number, or still a draft)</p>
      <Summary all={all} competencies={competencies} />
    </section>
  );
}
