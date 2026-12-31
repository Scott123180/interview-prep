import { RecordingViewSchema, type SttSettingsPatch, SttViewSchema, TranscriptSchema } from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';

/** Client for speech to text (specs/016-voice-answers/contracts/api.md). */
const BASE = '/api/settings/stt';
const audio = (blob: Blob, mime: string): RequestInit => ({ method: 'POST', headers: { 'content-type': mime }, body: blob });

export const getStt = () => request(SttViewSchema, BASE);
/** Only the given keys are written (D-267). */
export const saveStt = (patch: SttSettingsPatch) => request(SttViewSchema, BASE, jsonBody('PUT', patch));
export const restartStt = () => request(SttViewSchema, `${BASE}/restart`, { method: 'POST' });
export const restoreStt = () => request(SttViewSchema, `${BASE}/restore-defaults`, { method: 'POST' });
export const downloadSttModel = () => request(SttViewSchema, `${BASE}/download`, { method: 'POST' });
export const postRecording = (sessionId: string, blob: Blob, mime: string) => request(RecordingViewSchema, `/api/sessions/${encodeURIComponent(sessionId)}/recordings`, audio(blob, mime));
export const transcribeTest = (blob: Blob, mime: string) => request(TranscriptSchema, '/api/stt/transcribe', audio(blob, mime));
