import type { AppEnv } from '../app.ts';
import { readAppConfig, resolveConfigPath } from '../config/appConfig.ts';
import { DEFAULT_LIBRARY, resolveLibraryPath } from './libraryPath.ts';

/** The library folder the app config points at (the default when unset or invalid), as an absolute path. */
export async function currentLibraryDir(env: AppEnv, homeDir: string): Promise<string> {
  const config = await readAppConfig(resolveConfigPath(env, homeDir));
  return resolveLibraryPath(config.library ?? DEFAULT_LIBRARY, homeDir);
}
