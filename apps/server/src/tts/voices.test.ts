import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_TTS_SETTINGS, type InstalledVoice } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { describeVoice, resolveRoles, scanVoices } from './voices.ts';

const tempDir = useTempDir();

async function install(dir: string, id: string, json = JSON.stringify({ language: { code: id.split('-')[0] } })) {
  await writeFile(join(dir, `${id}.onnx`), 'model');
  await writeFile(join(dir, `${id}.onnx.json`), json);
}

const voice = (id: string) => describeVoice(id, id.split('-')[0]!);

describe('scanVoices', () => {
  it('lists voices with both files, sorted, with labels and the English flag', async () => {
    const dir = await tempDir();
    await install(dir, 'en_US-ryan-medium');
    await install(dir, 'de_DE-thorsten-medium');
    await writeFile(join(dir, 'en_US-amy-medium.onnx'), 'model only');
    await writeFile(join(dir, 'en_US-lessac-medium.onnx.part'), 'partial');
    expect(await scanVoices(dir)).toEqual([
      { id: 'de_DE-thorsten-medium', language: 'de_DE', label: 'Thorsten · de_DE · medium', english: false },
      { id: 'en_US-ryan-medium', language: 'en_US', label: 'Ryan · en_US · medium', english: true },
    ]);
  });

  it('falls back to the id when the voice settings cannot be read, and a missing folder has none', async () => {
    const dir = await tempDir();
    await install(dir, 'it_IT-paola-medium', 'not json');
    expect((await scanVoices(dir))[0]).toMatchObject({ language: 'it_IT', english: false });
    expect(await scanVoices(join(dir, 'nowhere'))).toEqual([]);
  });

  it('ignores files whose names are not voice ids', async () => {
    const dir = await tempDir();
    await mkdir(join(dir, 'sub'));
    await install(dir, 'bad name');
    expect(await scanVoices(dir)).toEqual([]);
  });
});

describe('resolveRoles', () => {
  const settings = DEFAULT_TTS_SETTINGS;
  const installed = (...ids: string[]): InstalledVoice[] => ids.map(voice);

  it('gives the interviewer lessac when installed and the coach another English voice', () => {
    expect(resolveRoles(settings, installed('en_US-amy-medium', 'en_US-lessac-medium'))).toEqual({
      interviewer: { voice: 'en_US-lessac-medium', problem: null },
      coach: { voice: 'en_US-amy-medium', problem: null },
    });
  });

  it('uses the first English voice without lessac, and the same voice for both when only one is installed', () => {
    expect(resolveRoles(settings, installed('de_DE-thorsten-medium', 'en_US-ryan-medium'))).toEqual({
      interviewer: { voice: 'en_US-ryan-medium', problem: null },
      coach: { voice: 'en_US-ryan-medium', problem: null },
    });
  });

  it('never picks a non-English voice automatically', () => {
    const roles = resolveRoles(settings, installed('de_DE-thorsten-medium'));
    expect(roles.interviewer).toEqual({ voice: null, problem: 'No English voice is installed. Pick a voice in Settings › Voices to download it.' });
    expect(roles.coach.voice).toBeNull();
  });

  it('uses a picked English voice and reports one that is gone instead of replacing it', () => {
    const roles = resolveRoles({ ...settings, interviewerVoice: 'en_US-lessac-medium', coachVoice: 'en_US-amy-medium' }, installed('de_DE-thorsten-medium', 'en_US-lessac-medium'));
    expect(roles.interviewer.voice).toBe('en_US-lessac-medium');
    expect(roles.coach).toEqual({ voice: null, problem: "The coach voice en_US-amy-medium isn't installed. Pick another in Settings › Voices." });
  });

  it('never uses a picked non-English voice and says why (025, D-409)', () => {
    const roles = resolveRoles({ ...settings, interviewerVoice: 'de_DE-thorsten-medium' }, installed('de_DE-thorsten-medium', 'en_US-lessac-medium'));
    expect(roles.interviewer).toEqual({ voice: null, problem: "The interviewer voice de_DE-thorsten-medium isn't an English voice. Pick another in Settings › Voices." });
  });

  it('gives the automatic coach a voice other than a picked interviewer voice', () => {
    const roles = resolveRoles({ ...settings, interviewerVoice: 'en_US-amy-medium' }, installed('en_US-amy-medium', 'en_US-lessac-medium'));
    expect(roles.coach.voice).toBe('en_US-lessac-medium');
  });
});
