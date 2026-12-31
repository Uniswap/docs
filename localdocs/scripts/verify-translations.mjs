import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(await readFile(join(root, 'source-manifest.json'), 'utf8'));
const baseline = join(root, manifest.baseline_directory);
const translations = join(root, 'translations/zh-CN');
const results = { sourceCommit: manifest.source_commit, counts: { translated: 0, missing: 0, failed: 0 }, missing: [], failures: [] };
const matches = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[0]);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fences = (text) => matches(text, /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm);
const withoutFences = (text) => text.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, '');
const destinations = (text) => [...text.matchAll(/\]\(([^\s)]+)(?:\s+[^)]*)?\)/g)].map((m) => m[1]).sort();
const components = (text) => matches(withoutFences(text), /<\/?[A-Z][\w.]*(?:\s[^<>]*?)?\s*\/?\s*>/g).map((tag) => tag.replace(/\s+(?:title|label|alt|description)=(?:"[^"]*"|'[^']*')/g, ''));
const tokens = (text) => matches(withoutFences(text), /`[^`\n]+`/g).sort();
const navigation = (value) => {
  if (Array.isArray(value)) return value.map(navigation);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'title').sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, navigation(item)]));
  if (typeof value === 'string' && /^---.*---$/.test(value)) return '---LABEL---';
  return value;
};
for (const [path, info] of Object.entries(manifest.files)) {
  if (!['page', 'navigation'].includes(info.kind)) continue;
  const destination = join(translations, path);
  try { await access(destination); } catch (error) { if (error.code !== 'ENOENT') throw error; results.missing.push(path); continue; }
  const source = await readFile(join(baseline, path), 'utf8');
  const target = await readFile(destination, 'utf8');
  const errors = [];
  if (info.kind === 'navigation') {
    try { if (!same(navigation(JSON.parse(source)), navigation(JSON.parse(target)))) errors.push('navigation structure or route changed'); }
    catch { errors.push('invalid navigation JSON'); }
  } else {
    if (!same(fences(source), fences(target))) errors.push('code blocks changed');
    if (!same(destinations(source), destinations(target))) errors.push('link or image destinations changed');
    if (!same(components(source), components(target))) errors.push('component structure or protected attributes changed');
    const available = tokens(target);
    for (const token of tokens(source)) { const index = available.indexOf(token); if (index < 0) errors.push(`missing inline code: ${token}`); else available.splice(index, 1); }
    const sourceHeadings = matches(withoutFences(source), /^#{1,6}(?=\s)/gm);
    const targetHeadings = matches(withoutFences(target), /^#{1,6}(?=\s)/gm);
    if (!same(sourceHeadings, targetHeadings)) errors.push('heading structure changed');
  }
  results.counts.translated++;
  if (errors.length) results.failures.push({ path, errors });
}
results.counts.missing = results.missing.length;
results.counts.failed = results.failures.length;
console.log(JSON.stringify(results, null, 2));
if (results.counts.failed || results.counts.missing) process.exitCode = 1;
