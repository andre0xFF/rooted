export function getVersion(cwd?: string): {
  VERSION: string;
  BUILD: string;
  SHA: string;
};
export function versionDefines(cwd?: string): Record<string, string>;
export function release(cwd?: string): string;
