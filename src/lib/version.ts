/** Build identifiers embedded at build time (ADR 0002). */
export interface AppVersion {
  /** `YYYY.M.N` for a tagged release, `dev` otherwise. */
  release: string;
  /** Commit count of HEAD. */
  build: string;
  /** Short commit SHA. */
  sha: string;
}

export const appVersion: AppVersion = {
  release: __ROOTED_VERSION__,
  build: __ROOTED_BUILD__,
  sha: __ROOTED_SHA__,
};

/** Formats as `2026.12.0 (347, a1b2c3d)` or `dev (348, e4f5a6b)`. */
export function formatVersion(v: AppVersion = appVersion): string {
  return `${v.release} (${v.build}, ${v.sha})`;
}
