import { type Brief, SECTION_LABELS } from '@interview-prep/shared';
import { Citations } from './Citations.tsx';
import { plural, sourceCount } from './format.ts';

/** One card per brief section, each finding with its citations (wireframe `role` note 5). */
export function BriefSections({ brief }: { brief: Brief }) {
  return (
    <div className="research-sections">
      {brief.sections.map((section) => (
        <section key={section.id} className="card" aria-labelledby={`research-${section.id}-title`}>
          <h3 id={`research-${section.id}-title`}>{SECTION_LABELS[section.id]}</h3>
          {section.findings.length === 0 ? <p className="hint">Nothing found with a source.</p> : (
            <ul className="plain-list research-findings">
              {section.findings.map((f, i) => <li key={i}>{f.text} <Citations refs={f.sources} sources={brief.sources} /></li>)}
            </ul>
          )}
          <p className="hint">{plural(sourceCount(section.findings), 'source')}</p>
        </section>
      ))}
    </div>
  );
}
