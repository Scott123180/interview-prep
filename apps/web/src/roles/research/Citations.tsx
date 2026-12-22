import type { Brief } from '@interview-prep/shared';

/** `[1] [3]` after a finding: each a link to its source, opening outside the app (FR-011). */
export function Citations({ refs, sources }: { refs: readonly number[]; sources: Brief['sources'] }) {
  return (
    <span className="citations">
      {refs.map((n) => {
        const source = sources.find((s) => s.n === n);
        if (!source) return null;
        return <a key={n} href={source.url} target="_blank" rel="noreferrer" aria-label={`Source ${n}: ${source.title}`} title={source.title}>{`[${n}]`}</a>;
      })}
    </span>
  );
}
