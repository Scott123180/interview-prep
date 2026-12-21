import { describe, expect, it } from 'vitest';
import { ApiErrorSchema, HealthSchema, LibrarySettingSchema, UpdateLibraryRequestSchema } from './index.ts';

describe('HealthSchema', () => {
  it('accepts an ok status with a version', () => {
    expect(HealthSchema.parse({ status: 'ok', version: '0.1.0' })).toEqual({ status: 'ok', version: '0.1.0' });
  });
});

describe('LibrarySettingSchema', () => {
  const setting = {
    path: '~/InterviewPrep',
    resolvedPath: '/home/me/InterviewPrep',
    exists: false,
    isDefault: true,
    configFile: '/home/me/.config/interview-prep/config.yaml',
  };

  it('accepts a setting without a config error', () => {
    expect(LibrarySettingSchema.parse(setting)).toEqual(setting);
  });

  it('accepts a config error that names the file and field', () => {
    const configError = { file: setting.configFile, field: 'library', message: 'Expected a string' };
    expect(LibrarySettingSchema.parse({ ...setting, configError }).configError).toEqual(configError);
  });

  it('rejects a setting without a resolved path', () => {
    const { resolvedPath: _omit, ...rest } = setting;
    expect(LibrarySettingSchema.safeParse(rest).success).toBe(false);
  });
});

describe('UpdateLibraryRequestSchema', () => {
  it('accepts a path string', () => {
    expect(UpdateLibraryRequestSchema.parse({ path: '/tmp/x' })).toEqual({ path: '/tmp/x' });
  });

  it('rejects a missing path', () => {
    expect(UpdateLibraryRequestSchema.safeParse({}).success).toBe(false);
  });
});

describe('ApiErrorSchema', () => {
  it('accepts an error with code, message and optional field', () => {
    const body = { error: { code: 'not_absolute', message: 'Use a full path.', field: 'path' } };
    expect(ApiErrorSchema.parse(body)).toEqual(body);
  });
});
