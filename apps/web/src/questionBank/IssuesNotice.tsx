import type { LoadIssue } from '@interview-prep/shared';
import { plural } from './format.ts';

/** Files that failed to load, by file, field and message (FR-032). Warnings alone show nothing. */
export function IssuesNotice({ issues }: { issues: readonly LoadIssue[] | undefined }) {
  const errors = (issues ?? []).filter((i) => i.severity === 'error');
  if (errors.length === 0) return null;
  const files = new Set(errors.map((i) => i.file)).size;
  return (
    <details className="notice-warning">
      <summary>{`${plural(files, 'file')} ${files === 1 ? 'has' : 'have'} problems`}</summary>
      <ul className="issue-list">
        {errors.map((i) => (
          <li key={`${i.file}#${i.field}#${i.message}`}>
            <code>{i.file}</code>
            <span>{`${i.field}: ${i.message}`}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
