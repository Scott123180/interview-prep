import type { CollectionSummary } from '@interview-prep/shared';
import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { useDocumentTitle } from '../shell/index.ts';
import { getCollections, getIssues, getQuestions, getTaxonomy } from './api.ts';
import { apiQuery, type BankView, parseView, viewParams } from './bankView.ts';
import { CategoriesPanel } from './CategoriesPanel.tsx';
import { CollectionsPanel } from './CollectionsPanel.tsx';
import { plural } from './format.ts';
import { IssuesNotice } from './IssuesNotice.tsx';
import { QuestionList } from './QuestionList.tsx';
import { Tabs } from '../ui/Tabs.tsx';
import { dataOf, useApi } from '../api/useApi.ts';

const TABS = [
  { id: 'categories', label: 'Categories' },
  { id: 'collections', label: 'Collections' },
] as const;

type Status = { message: string; isError?: boolean | undefined };

/** The bank's data: taxonomy, collections, load issues and the current list. */
function useBankData(view: BankView) {
  const taxonomy = useApi(getTaxonomy);
  const collections = useApi(getCollections);
  const issues = useApi(getIssues);
  const query = apiQuery(view);
  const list = useApi(() => getQuestions(query), JSON.stringify(query));
  const reloadAll = () => [taxonomy, collections, issues, list].forEach((x) => x.reload());
  return { taxonomy: dataOf(taxonomy.state), collections: dataOf(collections.state)?.collections, issues: dataOf(issues.state)?.issues, list: list.state, reloadAll };
}

/** Question bank (wireframe `question-bank`): categories, collections, search and the list. */
export function QuestionBankScreen() {
  useDocumentTitle('Question bank');
  const [params, setParams] = useSearchParams();
  const view = parseView(params);
  const data = useBankData(view);
  const arrived = (useLocation().state as { status?: string } | null)?.status;
  const [status, setStatus] = useState<Status>({ message: arrived ?? '' });
  const [searchText, setSearchText] = useState(view.q ?? '');

  const go = (next: BankView) => {
    setSearchText(next.q ?? '');
    setParams(viewParams(next));
  };
  const search = (text: string) => {
    setSearchText(text);
    setParams(viewParams({ tab: view.tab, q: text }), { replace: true });
  };
  const changed = (message: string, isError?: boolean) => {
    setStatus({ message, isError });
    if (!isError) data.reloadAll();
  };
  const created = (c: CollectionSummary) => {
    changed(`Created the collection "${c.name}". Select questions in the list to add them.`);
    go({ tab: 'collections', collection: c.id });
  };

  return (
    <section className="screen" aria-labelledby="screen-title">
      <div className="screen-header">
        <div>
          <h1 id="screen-title">Question bank</h1>
          <p className="lead">{data.taxonomy ? plural(data.taxonomy.total, 'question') : 'Loading…'}</p>
        </div>
        <div className="header-actions">
          <Link className="button" to="/question-bank/import">Import</Link>
          <Link className="button-primary" to="/question-bank/new">Add question</Link>
        </div>
      </div>
      <IssuesNotice issues={data.issues} />
      <div className="bank-toolbar">
        <Tabs label="Browse questions" idPrefix="bank" tabs={TABS} selected={view.tab} onSelect={(tab) => go({ ...view, tab: tab as BankView['tab'] })} />
        <input type="search" className="input search-input" aria-label="Search all questions" placeholder="Search all questions"
          value={searchText} onChange={(e) => search(e.target.value)} />
      </div>
      <div role="tabpanel" id="bank-panel-categories" aria-labelledby="bank-tab-categories" hidden={view.tab !== 'categories'}>
        <CategoriesPanel taxonomy={data.taxonomy} view={view} onPick={(category, subcategory) => go({ tab: 'categories', category, ...(subcategory ? { subcategory } : {}) })} />
      </div>
      <div role="tabpanel" id="bank-panel-collections" aria-labelledby="bank-tab-collections" hidden={view.tab !== 'collections'}>
        <CollectionsPanel collections={data.collections} selected={view.collection} onOpen={(collection) => go({ tab: 'collections', collection })} onCreated={created} />
      </div>
      <QuestionList view={view} list={data.list} taxonomy={data.taxonomy} collections={data.collections ?? []} onClear={() => go({ tab: view.tab })}
        onChanged={changed} onCollectionDeleted={(message) => { changed(message); go({ tab: 'collections' }); }} />
      <p role="status" className={status.isError ? 'status status-error' : 'status'}>{status.message}</p>
    </section>
  );
}
