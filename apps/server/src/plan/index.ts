// Public interface of the plan module (feature 012). Other server code imports from here only.
export { createPlanService, type PlanService, type PlanServiceOptions } from './service.ts';
export { diffOf, type PlanDiff } from './diff.ts';
export type { Proposal } from './options.ts';
export type { ReplanContext } from './context.ts';
export type { CoachPlanCheck } from './replan.ts';
