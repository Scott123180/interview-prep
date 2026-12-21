// Public interface of the AI layer (specs/005-llm-providers/contracts/provider.md).
// Feature code uses `forJob(job)` only and never names a concrete provider (constitution V).
export { AiFailure, isAiFailure } from './failures.ts';
export type { LlmConversation } from './provider.ts';
export { PromptError, type PromptFile, type PromptLoader } from './prompts.ts';
export { AiSettingsError, personalAiFile } from './settings.ts';
export { AiJobSettingError, type AiRuntime, type AiRuntimeOptions, createAiRuntime, type JobAi } from './runtime.ts';
export type { FakeScript } from './fake/provider.ts';
