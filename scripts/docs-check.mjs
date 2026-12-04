// Validates (1) internal markdown links resolve, (2) every spec lists test ids
// under a "## Test ids" heading, and (3) for a spec with `Status: shipped`, each
// id appears in a test file under src/. Draft and accepted specs describe work
// that is not built yet, so their ids only have to be listed.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const errors = [];

function walk(dir, pred, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === '.git') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, pred, out);
    else if (pred(p)) out.push(p);
  }
  return out;
}

const mdFiles = [
  join(root, 'README.md'),
  join(root, 'CONTRIBUTING.md'),
  ...walk(join(root, 'docs'), (p) => p.endsWith('.md')),
].filter(existsSync);

const strip = (s) => s.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');

for (const file of mdFiles) {
  const text = strip(readFileSync(file, 'utf8'));
  for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const href = m[1];
    if (/^([a-z]+:|#|mailto:)/i.test(href)) continue;
    const target = resolve(dirname(file), href.split('#')[0]);
    if (!existsSync(target)) {
      errors.push(`${relative(root, file)}: broken link -> ${href}`);
    }
  }
}

const testText = walk(join(root, 'src'), (p) => /\.test\.[jt]sx?$/.test(p))
  .map((p) => readFileSync(p, 'utf8'))
  .join('\n');

const specs = walk(
  join(root, 'docs', 'specs'),
  (p) => p.endsWith('.md') && !p.split('/').pop().startsWith('_'),
);
for (const file of specs) {
  const text = readFileSync(file, 'utf8');
  const start = text.indexOf('## Test ids');
  const body = start === -1 ? '' : text.slice(start + 11).split(/^## /m)[0];
  const ids = [...body.matchAll(/\b[A-Z]{2,}-\d+\b/g)].map((m) => m[0]);
  const rel = relative(root, file);
  if (ids.length === 0) errors.push(`${rel}: no test ids under "## Test ids"`);
  const status = /^Status:\s*(\w+)/m.exec(text)?.[1];
  if (!['draft', 'accepted', 'shipped'].includes(status))
    errors.push(`${rel}: "Status:" must be draft, accepted or shipped`);
  if (status !== 'shipped') continue;
  for (const id of new Set(ids)) {
    if (!testText.includes(id))
      errors.push(`${rel}: test id ${id} not found in src/**/*.test.*`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`docs-check ok: ${mdFiles.length} docs, ${specs.length} specs`);
