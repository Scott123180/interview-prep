// Public interface of the AI layer (specs/005-llm-providers/contracts/provider.md).
// Feature code uses `forJob(job)` only and never names a concrete provider (constitution V).
export { AiFailure, type FailureSource, isAiFailure } from './failures.ts';
export type { LlmConversation } from './provider.ts';
export { createPromptLoader, PromptError, type PromptFile, type PromptLoader } from './prompts.ts';
export { AiSettingsError, personalAiFile } from './settings.ts';
export { AiJobSettingError, type AiRuntime, type AiRuntimeOptions, type AiUsed, createAiRuntime, type JobAi } from './runtime.ts';
export type { FakeScript } from './fake/provider.ts';
