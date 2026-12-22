// Public interface of the speech output module (017): voices, the interviewer's voice, read aloud,
// spoken feedback and recorded answer playback.
export { deleteSavedAudio, downloadVoice, getSavedAudio, getTts, restartTts, saveTts, speakText } from './api.ts';
export { type TtsAvailability, useTtsAvailability } from './availability.ts';
export { AudioOutputContext, type AudioOutput, browserOutput, useAudioOutput } from './output.ts';
export { useSpeech } from './useSpeech.ts';
export { InterviewerVoice } from './InterviewerVoice.tsx';
export { lastInterviewerTurn, useInterviewerVoice } from './useInterviewerVoice.ts';
export { ListenToFeedback } from './ListenToFeedback.tsx';
export { AnswerAudio } from './AnswerAudio.tsx';
export { type ReadAloud, SpeakButton, useReadAloud } from './SpeakButton.tsx';
