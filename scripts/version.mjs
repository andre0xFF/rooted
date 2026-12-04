// Versioning per ADR 0002 (docs/adr/0002-calver-and-build-number-versioning.md).
// Usage: node scripts/version.mjs version | release
// Runs in the current directory, which must be inside a git repository.
import { execFileSync } from 'node:child_process';

const RELEASE_TAG = /^v(\d{4}\.\d{1,2}\.\d+)$/;

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

/** Release version on HEAD (tag without the `v`), or `dev`. */
function releaseVersion() {
  const tags = git('tag', '--points-at', 'HEAD').split('\n');
  const match = tags.map((t) => RELEASE_TAG.exec(t)).find(Boolean);
  return match ? match[1] : 'dev';
}

/** The three identifiers of HEAD as KEY=value lines. */
function version() {
  return [
    `VERSION=${releaseVersion()}`,
    `BUILD=${git('rev-list', '--count', 'HEAD')}`,
    `SHA=${git('rev-parse', '--short', 'HEAD')}`,
  ].join('\n');
}

/** Tags HEAD as the next `vYYYY.M.N` release and returns the tag name. */
function release() {
  if (git('rev-parse', '--abbrev-ref', 'HEAD') !== 'main')
    throw new Error('refusing to release: HEAD is not on main');
  if (git('status', '--porcelain') !== '')
    throw new Error('refusing to release: working tree is dirty');
  if (releaseVersion() !== 'dev')
    throw new Error('refusing to release: HEAD already has a release tag');

  const now = new Date();
  const prefix = `v${now.getUTCFullYear()}.${now.getUTCMonth() + 1}.`;
  const taken = git('tag', '--list', `${prefix}*`)
    .split('\n')
    .filter((t) => RELEASE_TAG.test(t)).length;
  const tag = `${prefix}${taken}`;
  git('tag', tag);
  return tag;
}

const commands = { version, release };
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
