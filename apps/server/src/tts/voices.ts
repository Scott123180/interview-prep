import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_VOICE, type InstalledVoice, type RoleVoice, type TtsSettings, VoiceIdSchema } from '@interview-prep/shared';
import { exists, list } from '../sidecar/index.ts';

/** Installed Piper voices and which one each role speaks with (research R6). */

export function describeVoice(id: string, language: string): InstalledVoice {
  const [, name = id, quality] = id.split('-');
  const label = [name.charAt(0).toUpperCase() + name.slice(1), language, quality].filter(Boolean).join(' · ');
  return { id, language, label, english: language.toLowerCase().startsWith('en') };
}

async function languageOf(file: string, id: string): Promise<string> {
  try {
    const data = JSON.parse(await readFile(file, 'utf8')) as { language?: { code?: unknown } };
    if (typeof data.language?.code === 'string' && data.language.code) return data.language.code;
  } catch {
    // unreadable settings: fall back to the id's language part
  }
  return id.split('-')[0]!;
}

/** Voices with both `<id>.onnx` and `<id>.onnx.json` in the folder, sorted by id. */
export async function scanVoices(dir: string): Promise<InstalledVoice[]> {
  const ids = (await list(dir)).filter((f) => f.endsWith('.onnx')).map((f) => f.slice(0, -'.onnx'.length)).filter((id) => VoiceIdSchema.safeParse(id).success).sort();
  const voices: InstalledVoice[] = [];
  for (const id of ids) {
    const config = join(dir, `${id}.onnx.json`);
    if (await exists(config)) voices.push(describeVoice(id, await languageOf(config, id)));
  }
  return voices;
}

const NO_ENGLISH = 'No English voice is installed. Pick a voice in Settings › Voices to download it.';
const missing = (role: string, id: string) => `The ${role} voice ${id} isn't installed. Pick another in Settings › Voices.`;
const notEnglish = (role: string, id: string) => `The ${role} voice ${id} isn't an English voice. Pick another in Settings › Voices.`;
const found = (voice: string): RoleVoice => ({ voice, problem: null });

/** A voice picked for a role: used only when installed and English (025, D-409). */
function picked(role: string, id: string, installed: readonly InstalledVoice[]): RoleVoice {
  const voice = installed.find((v) => v.id === id);
  if (!voice) return { voice: null, problem: missing(role, id) };
  return voice.english ? found(id) : { voice: null, problem: notEnglish(role, id) };
}

/** Automatic interviewer: the default voice, else the first English voice. Never a non-English voice. */
function autoInterviewer(installed: readonly InstalledVoice[]): RoleVoice {
  const english = installed.filter((v) => v.english);
  const voice = english.find((v) => v.id === DEFAULT_VOICE) ?? english[0];
  return voice ? found(voice.id) : { voice: null, problem: NO_ENGLISH };
}

/** Automatic coach: an English voice other than the interviewer's (the default first), else the same one. */
function autoCoach(installed: readonly InstalledVoice[], interviewer: string | null): RoleVoice {
  const english = installed.filter((v) => v.english);
  const others = english.filter((v) => v.id !== interviewer);
  const voice = others.find((v) => v.id === DEFAULT_VOICE) ?? others[0] ?? english[0];
  return voice ? found(voice.id) : { voice: null, problem: NO_ENGLISH };
}

export function resolveRoles(settings: TtsSettings, installed: readonly InstalledVoice[]): { interviewer: RoleVoice; coach: RoleVoice } {
  const interviewer = settings.interviewerVoice === 'auto' ? autoInterviewer(installed) : picked('interviewer', settings.interviewerVoice, installed);
  const coach = settings.coachVoice === 'auto' ? autoCoach(installed, interviewer.voice) : picked('coach', settings.coachVoice, installed);
  return { interviewer, coach };
}
