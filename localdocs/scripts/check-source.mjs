import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const sourceRoot = process.argv[2];
if (!sourceRoot) {
  console.error('Usage: node scripts/check-source.mjs /path/to/uniswap');
  process.exitCode = 2;
} else {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const manifest = JSON.parse(await readFile(join(root, 'source-manifest.json'), 'utf8'));
  const source = resolve(sourceRoot, manifest.source_directory);
  const changes = { added: [], changed: [], missing: [], unchanged: 0 };
  const seen = new Set();
  async function scan(directory, prefix = '') {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      const path = join(directory, entry.name);
      if (entry.isDirectory()) { await scan(path, relative); continue; }
      if (!entry.isFile()) continue;
      seen.add(relative);
      if (!(relative in manifest.files)) { changes.added.push(relative); continue; }
      const sha256 = createHash('sha256').update(await readFile(path)).digest('hex');
      if (sha256 === manifest.files[relative].sha256) changes.unchanged++;
      else changes.changed.push(relative);
    }
  }
  await scan(source);
  for (const path of Object.keys(manifest.files)) if (!seen.has(path)) changes.missing.push(path);
  for (const key of ['added', 'changed', 'missing']) changes[key].sort();
  console.log(JSON.stringify(changes, null, 2));
}
