import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const sourceRoot = process.argv[2];
if (!sourceRoot) {
  console.error('Usage: npm run check:source -- /path/to/uniswap');
  process.exitCode = 2;
} else {
  const statusPath = fileURLToPath(new URL('../../translation-status.json', import.meta.url));
  const status = JSON.parse(await readFile(statusPath, 'utf8'));
  const sourcePath = resolve(sourceRoot, status.source.path);
  try {
    const contents = await readFile(sourcePath);
    const hash = createHash('sha256').update(contents).digest('hex');
    const changed = hash !== status.source.sha256;
    console.log(JSON.stringify({ path: sourcePath, baseline: status.source.sha256, current: hash, status: changed ? 'changed-needs-review' : 'unchanged' }, null, 2));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    console.log(JSON.stringify({ path: sourcePath, status: 'missing-needs-review' }, null, 2));
  }
}
