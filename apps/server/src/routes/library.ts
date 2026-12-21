import { type LibrarySetting, UpdateLibraryRequestSchema } from '@interview-prep/shared';
import { Hono } from 'hono';
import type { AppDeps } from '../app.ts';
import { type LoadedAppConfig, readAppConfig, resolveConfigPath, setLibrary, writeAppConfig } from '../config/appConfig.ts';
import { apiError } from '../errors.ts';
import { checkLibraryPath, DEFAULT_LIBRARY, ensureLibraryFolder, folderExists, resolveLibraryPath } from '../library/libraryPath.ts';

async function toSetting(config: LoadedAppConfig, homeDir: string): Promise<LibrarySetting> {
  const path = config.library ?? DEFAULT_LIBRARY;
  const resolvedPath = resolveLibraryPath(path, homeDir);
  const setting: LibrarySetting = {
    path,
    resolvedPath,
    exists: await folderExists(resolvedPath),
    isDefault: config.library === undefined,
    configFile: config.file,
  };
  return config.error ? { ...setting, configError: config.error } : setting;
}

async function readBody(request: Request): Promise<string | undefined> {
  try {
    const parsed = UpdateLibraryRequestSchema.safeParse(await request.json());
    return parsed.success ? parsed.data.path : undefined;
  } catch {
    return undefined;
  }
}

/** GET and PUT /settings/library (specs/001-app-shell/contracts/api.md). The config is read per request; saving reloads content from the new folder. */
export function libraryRoutes({ env, homeDir, content }: AppDeps): Hono {
  const configFile = () => resolveConfigPath(env, homeDir);
  return new Hono()
    .get('/settings/library', async (c) => c.json(await toSetting(await readAppConfig(configFile()), homeDir)))
    .put('/settings/library', async (c) => {
      const raw = await readBody(c.req.raw);
      if (raw === undefined) return c.json(apiError('invalid_request', 'Send a JSON body with a "path" string.', 'path'), 400);
      const path = raw.trim();
      const invalid = checkLibraryPath(path);
      if (invalid) return c.json(apiError(invalid.code, invalid.message, 'path'), 400);
      const config = await readAppConfig(configFile());
      if (config.error && !config.document) {
        return c.json(apiError('config_invalid', `Fix or delete ${config.file} first. ${config.error.message}`), 409);
      }
      const resolvedPath = resolveLibraryPath(path, homeDir);
      const problem = await ensureLibraryFolder(resolvedPath);
      if (problem) return c.json(apiError(problem.code, problem.message, 'path'), problem.code === 'not_a_directory' ? 400 : 422);
      await writeAppConfig(config.file, setLibrary(config.document, path));
      await content.setLibraryDir(resolvedPath);
      return c.json(await toSetting(await readAppConfig(config.file), homeDir));
    });
}
