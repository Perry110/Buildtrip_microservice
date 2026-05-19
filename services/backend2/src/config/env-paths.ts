import { isAbsolute, join, resolve } from 'path';

/** `website_platform/` root — override with `WEBSITE_PLATFORM_ROOT` in Docker. */
export const WEBSITE_PLATFORM_ROOT = process.env.WEBSITE_PLATFORM_ROOT
  ? resolve(process.env.WEBSITE_PLATFORM_ROOT)
  : join(process.cwd(), '..', '..');

export const WEBSITE_PLATFORM_DATASET_DIR = join(WEBSITE_PLATFORM_ROOT, 'dataset');

export const backendEnvFilePaths = (): string[] => {
  const root = WEBSITE_PLATFORM_ROOT;
  const nodeEnv = process.env.NODE_ENV;
  return [
    join(root, '.env.local'),
    ...(nodeEnv ? [join(root, `.env.${nodeEnv}`)] : []),
    join(root, '.env.backend2'),
    join(root, '.env'),
  ];
};

/** Resolve CSV path from `website_platform/dataset/` or absolute path. */
export function resolveWebsitePlatformDatasetPath(relativeOrAbsolutePath: string): string {
  if (isAbsolute(relativeOrAbsolutePath)) {
    return relativeOrAbsolutePath;
  }
  return resolve(WEBSITE_PLATFORM_ROOT, relativeOrAbsolutePath);
}
