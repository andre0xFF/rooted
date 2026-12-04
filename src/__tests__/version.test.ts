import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { afterEach, beforeEach, expect, test } from '@rstest/core';

import { appVersion, formatVersion } from '../lib/version';

const script = resolve(process.cwd(), 'scripts/version.mjs');
let repo: string;

const git = (...args: string[]) =>
  execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
const run = (cmd: 'version' | 'release') =>
  execFileSync('node', [script, cmd], { cwd: repo, encoding: 'utf8' }).trim();
const fails = (cmd: 'version' | 'release') => {
  try {
    run(cmd);
  } catch (e) {
    return String((e as { stderr?: unknown }).stderr);
  }
  return null;
};
let n = 0;
const commit = () => {
  writeFileSync(join(repo, 'f.txt'), String(n++));
  git('add', '.');
  git('commit', '-m', `c${n}`);
};
const utcPrefix = () => {
  const d = new Date();
  return `v${d.getUTCFullYear()}.${d.getUTCMonth() + 1}.`;
};

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'rooted-version-'));
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 't@example.com');
  git('config', 'user.name', 'Test');
  commit();
  commit();
});
afterEach(() => rmSync(repo, { recursive: true, force: true }));

test('VER-001 untagged commit gives dev, commit count and short SHA', () => {
  expect(run('version')).toBe(
    `VERSION=dev\nBUILD=2\nSHA=${git('rev-parse', '--short', 'HEAD')}`,
  );
});

test('VER-002 a tagged commit gives the tag as release version', () => {
  git('tag', 'v2026.12.0');
  expect(run('version')).toContain('VERSION=2026.12.0\n');
});

test('VER-003 release numbers releases within the month from 0', () => {
  expect(run('release')).toBe(`${utcPrefix()}0`);
  commit();
  expect(run('release')).toBe(`${utcPrefix()}1`);
  expect(git('tag', '--points-at', 'HEAD')).toBe(`${utcPrefix()}1`);
});

test('VER-004 release refuses dirty tree, off main, or tagged commit', () => {
  writeFileSync(join(repo, 'f.txt'), 'dirty');
  expect(fails('release')).toContain('dirty');
  git('checkout', '-q', '.');

  git('tag', 'v2026.12.0');
  expect(fails('release')).toContain('already has a release tag');
  git('tag', '-d', 'v2026.12.0');

  git('checkout', '-q', '-b', 'feature');
  expect(fails('release')).toContain('not on main');
  expect(git('tag')).toBe('');
});

test('VER-005 the app exposes release, build and SHA', () => {
  expect(appVersion).toEqual({
    release: '2026.12.0',
    build: '347',
    sha: 'a1b2c3d',
  });
  expect(formatVersion()).toBe('2026.12.0 (347, a1b2c3d)');
  expect(formatVersion({ release: 'dev', build: '348', sha: 'e4f5a6b' })).toBe(
    'dev (348, e4f5a6b)',
  );
});
