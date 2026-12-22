import { ApiErrorSchema, AudioDeletedSchema, SavedAudioSchema, type SpeechRole, type TtsSettingsPatch, TtsViewSchema } from '@interview-prep/shared';
import { jsonBody, request, type Result, UNREACHABLE } from '../api/request.ts';

/** Client for voices (specs/017-spoken-voice/contracts/api.md). */
const BASE = '/api/settings/tts';

export const getTts = () => request(TtsViewSchema, BASE);
export const saveTts = (patch: TtsSettingsPatch) => request(TtsViewSchema, BASE, jsonBody('PUT', patch));
export const restartTts = () => request(TtsViewSchema, `${BASE}/restart`, { method: 'POST' });
export const downloadVoice = (voice: string) => request(TtsViewSchema, `${BASE}/download`, jsonBody('POST', { voice }));
export const getSavedAudio = () => request(SavedAudioSchema, '/api/audio');
export const deleteSavedAudio = () => request(AudioDeletedSchema, '/api/audio', { method: 'DELETE' });

/** WAV audio of the text in the role's voice; failures carry the server's plain message. */
export async function speakText(text: string, role: SpeechRole): Promise<Result<Blob>> {
  let response: Response;
  try {
    response = await fetch('/api/tts/speak', jsonBody('POST', { text, role }));
  } catch {
    return { ok: false, error: UNREACHABLE };
  }
  if (response.ok) return { ok: true, data: await response.blob() };
  const parsed = ApiErrorSchema.safeParse(await response.json().catch(() => undefined));
  return { ok: false, error: parsed.success ? parsed.data.error : { code: 'tts_failed', message: `The voice request failed (${response.status}).` } };
}
