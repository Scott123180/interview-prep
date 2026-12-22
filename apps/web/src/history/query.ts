import { HISTORY_QUERY_KEYS } from '@interview-prep/shared';

/** The History filters as plain strings, the way the URL holds them (research R6). */
export type QueryState = Partial<Record<(typeof HISTORY_QUERY_KEYS)[number], string>>;

export function queryFromParams(params: URLSearchParams): QueryState {
  const query: QueryState = {};
  for (const key of HISTORY_QUERY_KEYS) {
    const value = params.get(key);
    if (value) query[key] = value;
  }
  return query;
}

export function paramsFromQuery(query: QueryState): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of HISTORY_QUERY_KEYS) {
    const value = query[key];
    if (value) params.set(key, value);
  }
  return params;
}

export const isFiltered = (query: QueryState) => HISTORY_QUERY_KEYS.some((key) => Boolean(query[key]));
