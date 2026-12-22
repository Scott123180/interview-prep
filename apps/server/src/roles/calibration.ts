import { type CalibrationAnswer, calibrationAnswerSchema, type Role, type ScaleTrack } from '@interview-prep/shared';
import type { AiRuntime, PromptLoader } from '../ai/index.ts';

export const CALIBRATION_PROMPT_ID = 'calibration/system';
const REQUEST_PROMPT_ID = 'calibration/role';
/** One small structured answer at medium effort (research R4). */
export const CALIBRATION_TIMEOUT_MS = 120_000;
const NOT_GIVEN = 'not given';

/** The track's levels as plain lines: `- id: Name. Summary`. */
export const levelsText = (track: ScaleTrack) => track.levels.map((l) => `- ${l.id}: ${l.name}. ${l.summary}`).join('\n');

/** The request for one role: only what the person entered and the app's scale (FR-016). */
export function calibrationRequest(prompts: PromptLoader, role: Role, track: ScaleTrack): Promise<string> {
  return prompts.render(REQUEST_PROMPT_ID, {
    company: role.company,
    title: role.title,
    track_name: track.name,
    level_name: role.levelName ?? NOT_GIVEN,
    job_description: role.jobDescription ?? NOT_GIVEN,
    levels: levelsText(track),
  });
}

/** One `calibration` job call per suggestion; failures are thrown as typed AiFailures (no fallback). */
export function createCalibration(ai: AiRuntime) {
  const job = ai.forJob('calibration');
  return {
    setting: () => job.setting(),
    async suggest(role: Role, track: ScaleTrack): Promise<CalibrationAnswer> {
      const [system, prompt] = await Promise.all([ai.prompts.render(CALIBRATION_PROMPT_ID), calibrationRequest(ai.prompts, role, track)]);
      const ids = track.levels.map((l) => l.id) as [string, ...string[]];
      return job.complete({ promptId: CALIBRATION_PROMPT_ID, system, prompt, schema: calibrationAnswerSchema(ids), timeoutMs: CALIBRATION_TIMEOUT_MS });
    },
  };
}
