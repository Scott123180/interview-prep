// Public interface of the history module (feature 008). Other server code imports from here only.
export { createHistoryService, type HistoryService, type HistoryServiceOptions } from './service.ts';
export type { SessionFact, SoloFact } from './facts.ts';
