import { AI_JOBS, type AiJob, JOB_LABELS, type JobRow, type JobSetting, type JobStatus, type ProviderStatus, WEB_TOOL_JOBS } from '@interview-prep/shared';

/** A job row's status before any test (contracts/api.md, rules 1–4). */
export function rowStatus(setting: JobSetting, provider: ProviderStatus | undefined, testMode: boolean): JobStatus {
  if (testMode) return { state: 'ready', message: 'ready (fake provider)' };
  if (provider?.problem) return { state: provider.problem, message: provider.message };
  const family = provider?.models?.find((m) => m.id === setting.model);
  if (setting.provider === 'antigravity' && provider?.models && !family?.efforts.includes(setting.effort)) {
    return {
      state: 'model_not_offered',
      message: `${setting.model} at effort ${setting.effort} isn't offered by your Antigravity CLI. Choose another model or effort.`,
    };
  }
  return { state: 'ready', message: 'ready' };
}

export function jobRows(jobs: Record<AiJob, JobSetting>, statuses: ProviderStatus[], testMode: boolean, defaults: Record<AiJob, JobSetting>): JobRow[] {
  return AI_JOBS.map((job) => {
    const setting = jobs[job];
    const provider = statuses.find((s) => s.provider === setting.provider);
    return { job, label: JOB_LABELS[job], setting, defaultSetting: defaults[job], webTools: WEB_TOOL_JOBS.includes(job), status: rowStatus(setting, provider, testMode) };
  });
}
