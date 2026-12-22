// Public interface of speech to text (feature 016). Other server code imports from here only;
// feature code never names a concrete provider (constitution V).
export { isSttFailure, SttFailure, type SttFailureKind } from './failures.ts';
export type { SttProvider } from './provider.ts';
export { personalSttFile, SttSettingsError } from './settings.ts';
export { createSttRuntime, type SttRuntime, type SttRuntimeOptions } from './runtime.ts';
export { createFakeStt, type FakeSttScript } from './fake.ts';
