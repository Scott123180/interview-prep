import {
  type AiJob,
  type AiSettingsView,
  CLAUDE_EFFORTS,
  CLAUDE_MODELS,
  CLAUDE_ONLY_JOBS,
  DEFAULT_JOB_SETTINGS,
  type Effort,
  EFFORTS,
  type GeminiModel,
  type JobSetting,
  PROVIDER_LABELS,
  type ProviderId,
} from '@interview-prep/shared';

export interface Option {
  value: string;
  label: string;
  disabled?: boolean;
}

/** The Gemini families the Antigravity CLI listed; null when it listed none (missing, signed out, failed). */
export function geminiModels(view: AiSettingsView): GeminiModel[] | null {
  const models = view.providers.find((p) => p.provider === 'antigravity')?.models;
  return models && models.length > 0 ? models : null;
}

/** Why Gemini cannot be picked for this job now, shown beside the list (025: the option label stays short). */
export function providerHint(job: AiJob, setting: JobSetting, view: AiSettingsView): string | undefined {
  if (CLAUDE_ONLY_JOBS.includes(job)) return 'Research runs on Claude only.';
  if (!geminiModels(view) && setting.provider !== 'antigravity') return 'Antigravity CLI not available.';
  return undefined;
}

export function providerOptions(job: AiJob, setting: JobSetting, view: AiSettingsView): Option[] {
  const claude = { value: 'claude', label: PROVIDER_LABELS.claude };
  const gemini = { value: 'antigravity', label: PROVIDER_LABELS.antigravity };
  return [claude, providerHint(job, setting, view) ? { ...gemini, disabled: true } : gemini];
}

/** The list, plus the current value marked when it is not in it, so a select always shows what is saved. */
function withCurrent(options: Option[], current: string, note: string): Option[] {
  return options.some((o) => o.value === current) ? options : [...options, { value: current, label: `${current} (${note})` }];
}

export function modelOptions(setting: JobSetting, view: AiSettingsView): Option[] {
  if (setting.provider === 'claude') return withCurrent(CLAUDE_MODELS.map((m) => ({ value: m.id, label: m.label })), setting.model, 'custom');
  const listed = (geminiModels(view) ?? []).map((m) => ({ value: m.id, label: m.label }));
  return withCurrent(listed, setting.model, 'not offered');
}

function offeredEfforts(setting: JobSetting, view: AiSettingsView): readonly Effort[] {
  if (setting.provider === 'claude') return CLAUDE_EFFORTS;
  return geminiModels(view)?.find((m) => m.id === setting.model)?.efforts ?? [];
}

export function effortOptions(setting: JobSetting, view: AiSettingsView): Option[] {
  return withCurrent(offeredEfforts(setting, view).map((e) => ({ value: e, label: e })), setting.effort, 'not offered');
}

/** The offered effort closest to `preferred`; on a tie the lower one (cheaper and faster). */
export function nearestEffort(preferred: Effort, offered: readonly Effort[]): Effort {
  const rank = (e: Effort) => EFFORTS.indexOf(e);
  const sorted = [...offered].sort((a, b) => Math.abs(rank(a) - rank(preferred)) - Math.abs(rank(b) - rank(preferred)) || rank(a) - rank(b));
  return sorted[0] ?? preferred;
}

/** A new provider starts from its default model and the effort closest to the job's default (spec FR-018). */
export function switchProvider(job: AiJob, provider: ProviderId, view: AiSettingsView): JobSetting {
  const effort = DEFAULT_JOB_SETTINGS[job].effort;
  if (provider === 'claude') return { provider, model: CLAUDE_MODELS[0]!.id, effort: nearestEffort(effort, CLAUDE_EFFORTS) };
  const family = geminiModels(view)?.[0];
  return { provider, model: family?.id ?? '', effort: nearestEffort(effort, family?.efforts ?? []) };
}

export function switchModel(setting: JobSetting, model: string, view: AiSettingsView): JobSetting {
  const next = { ...setting, model };
  return setting.provider === 'claude' ? next : { ...next, effort: nearestEffort(setting.effort, offeredEfforts(next, view)) };
}

/** "Claude · Sonnet 5.5" */
export function describeModel(setting: JobSetting, view: AiSettingsView): string {
  const model = modelOptions(setting, view).find((o) => o.value === setting.model)?.label ?? setting.model;
  return `${PROVIDER_LABELS[setting.provider]} · ${model}`;
}

/** "Claude · Sonnet 5.5 · effort high" */
export function describeSetting(setting: JobSetting, view: AiSettingsView): string {
  return `${describeModel(setting, view)} · effort ${setting.effort}`;
}
