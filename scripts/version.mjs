// Versioning per ADR 0002 (docs/adr/0002-calver-and-build-number-versioning.md).
// CLI: node scripts/version.mjs version | release   (runs in the current directory)
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const RELEASE_TAG = /^v(\d{4}\.(?:[1-9]|1[0-2])\.\d+)$/;

const gitIn =
  (cwd) =>
  (/** @type {string[]} */ ...args) =>
    execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

const lines = (text) => (text === '' ? [] : text.split('\n'));

/** Release version on HEAD (tag without the `v`), or `dev`. */
function releaseVersion(git) {
  const match = lines(git('tag', '--points-at', 'HEAD'))
    .map((t) => RELEASE_TAG.exec(t))
    .find(Boolean);
  return match ? match[1] : 'dev';
}

/** The three identifiers of HEAD. */
export function getVersion(cwd = process.cwd()) {
  const git = gitIn(cwd);
  return {
    VERSION: releaseVersion(git),
    BUILD: git('rev-list', '--count', 'HEAD'),
    SHA: git('rev-parse', '--short', 'HEAD'),
  };
}

/** The identifiers as the compile-time constants the web build embeds. */
export function versionDefines(cwd = process.cwd()) {
  const v = getVersion(cwd);
  return {
    __ROOTED_VERSION__: JSON.stringify(v.VERSION),
    __ROOTED_BUILD__: JSON.stringify(v.BUILD),
    __ROOTED_SHA__: JSON.stringify(v.SHA),
  };
}

/** Tags HEAD as the next `vYYYY.M.N` release and returns the tag name. */
export function release(cwd = process.cwd()) {
  const git = gitIn(cwd);
  if (git('rev-parse', '--abbrev-ref', 'HEAD') !== 'main')
    throw new Error('refusing to release: HEAD is not on main');
  if (git('status', '--porcelain') !== '')
    throw new Error('refusing to release: working tree is dirty');
  if (releaseVersion(git) !== 'dev')
    throw new Error('refusing to release: HEAD already has a release tag');

  let remoteMain;
  try {
    remoteMain = git('rev-parse', '--verify', '--quiet', 'origin/main');
  } catch {
    remoteMain = '';
  }
  if (remoteMain !== git('rev-parse', 'HEAD'))
    throw new Error(
      'refusing to release: HEAD is not origin/main (run `git fetch --tags origin`, then update main)',
    );

  const now = new Date();
  const prefix = `v${now.getUTCFullYear()}.${now.getUTCMonth() + 1}.`;
  const used = lines(git('tag', '--list', `${prefix}*`))
    .filter((t) => RELEASE_TAG.test(t))
    .map((t) => Number(t.slice(prefix.length)));
  const tag = `${prefix}${used.length ? Math.max(...used) + 1 : 0}`;
  git('tag', tag);
  return tag;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const commands = {
    version: () =>
      Object.entries(getVersion())
        .map(([k, v]) => `${k}=${v}`)
        .join('\n'),
    release,
  };
  const run = commands[process.argv[2]];
  if (!run) {
    console.error('usage: node scripts/version.mjs version | release');
    process.exit(2);
  }
  try {
    console.log(run());
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  }
}
