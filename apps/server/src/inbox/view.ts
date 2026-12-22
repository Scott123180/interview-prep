import type { AiUsedInfo, ChangeView, FileIssue, InboxItem, InboxView, RoleSummary } from '@interview-prep/shared';
import type { ChangeLog } from './changeLog.ts';

const RECENT_CHANGES = 20;

export interface ViewParts {
  libraryDir: string | undefined;
  folder: string | undefined;
  items: InboxItem[];
  issues: FileIssue[];
  log: ChangeLog;
  roles: RoleSummary[];
  extraction: AiUsedInfo;
}

const newestFirst = (a: InboxItem, b: InboxItem) => b.received.localeCompare(a.received) || b.id.localeCompare(a.id);

/** The Inbox screen's data (data-model.md InboxView): items newest first, the last 20 changes. */
export function buildView(parts: ViewParts): InboxView {
  const titles = new Map(parts.items.map((i) => [i.id, i.title]));
  const roleNames = new Map(parts.roles.map((r) => [r.slug, `${r.company} · ${r.title}`]));
  const changes: ChangeView[] = parts.log.applies
    .slice(-RECENT_CHANGES)
    .reverse()
    .map((c) => ({
      id: c.id, at: c.at, item: c.item, itemTitle: titles.get(c.item) ?? null, suggestion: c.suggestion, role: c.role,
      roleName: roleNames.get(c.role) ?? null, type: c.type, summary: c.summary, undoneAt: parts.log.undone.get(c.id) ?? null,
    }));
  return {
    library: parts.libraryDir !== undefined,
    folder: parts.folder ?? null,
    items: [...parts.items].sort(newestFirst),
    issues: [...parts.issues, ...parts.log.issues],
    changes,
    roles: parts.roles.map((r) => ({ slug: r.slug, company: r.company, title: r.title, stage: r.stage, archived: r.archived })),
    extraction: parts.extraction,
  };
}
