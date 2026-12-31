import { readFile, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(await readFile(join(root, 'source-manifest.json'), 'utf8'));
const base = join(root, 'translations/zh-CN');
const pages = Object.entries(manifest.files).filter(([, info]) => info.kind === 'page');
const groups = new Map();
for (const [path] of pages) {
  const group = path.split('/')[0];
  if (!groups.has(group)) groups.set(group, { present: 0, total: 0, missing: [] });
  const item = groups.get(group);
  item.total++;
  try { await access(join(base, path)); item.present++; }
  catch (error) { if (error.code !== 'ENOENT') throw error; item.missing.push(path); }
}
const present = [...groups.values()].reduce((n, g) => n + g.present, 0);
console.log(JSON.stringify({ metric: 'translation files present; not a quality or review measure', source_commit: manifest.source_commit, pages: { present, total: pages.length, percent: Number((100 * present / pages.length).toFixed(1)) }, sections: Object.fromEntries([...groups].sort(([a], [b]) => a.localeCompare(b))) }, null, 2));
