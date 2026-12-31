// Generate a local preview from the translations available at the time of this run.
// Generated files are recorded with hashes so local edits are never overwritten.
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const preview = fileURLToPath(new URL('..', import.meta.url));
const translations = path.resolve(preview, '../translations/zh-CN');
const source = path.resolve(preview, '../../content');
const docs = path.join(preview, 'docs');
const manifestPath = path.join(preview, '.generated-content.json');
const hash = data => createHash('sha256').update(data).digest('hex');
const posix = p => p.split(path.sep).join('/');
const inside = (root, file) => file === root || file.startsWith(root + path.sep);
const readOptional = async file => { try { return await readFile(file); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
const entries = async dir => { try { return await readdir(dir, { withFileTypes: true }); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };
const oldManifest = JSON.parse((await readOptional(manifestPath))?.toString() || '{}');
const manifest = { ...oldManifest };
const current = new Set();
const warnings = [];

async function generated(file, data) {
  const key = posix(path.relative(preview, file));
  const existing = await readOptional(file);
  if (existing && hash(existing) !== hash(data) && hash(existing) !== oldManifest[key]) {
    throw new Error(`Refusing to overwrite a non-generated or edited file: ${file}`);
  }
  await mkdir(path.dirname(file), { recursive: true });
  if (!existing) {
    // Exclusive creation protects a file created between the read and write.
    await writeFile(file, data, { flag: 'wx' });
  } else if (hash(existing) !== hash(data)) {
    await writeFile(file, data);
  }
  manifest[key] = hash(data);
  current.add(key);
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
}

async function walk(dir, prefix = '') {
  const result = [];
  for (const item of (await entries(dir)).sort((a, b) => a.name.localeCompare(b.name))) {
    const rel = path.join(prefix, item.name);
    if (item.isDirectory()) result.push(...await walk(path.join(dir, item.name), rel));
    else if (item.isFile() && item.name.endsWith('.mdx')) result.push(posix(rel));
  }
  return result;
}
await mkdir(path.join(preview, 'generated-static'), { recursive: true });
const translated = await walk(translations);
const translatedSet = new Set(translated.map(p => p.slice(0, -4)));
if (!translated.length) warnings.push(`No translated MDX files found in ${translations}`);

for (const rel of translated) {
  let text = (await readFile(path.join(translations, rel))).toString('utf8');
  const imports = [
    ...text.matchAll(/^\s*import\b[^\n]*?\bfrom\s*["']([^"']+)["'][^\n]*$/gm),
    ...text.matchAll(/^\s*import\s*["']([^"']+)["'][^\n]*$/gm),
  ].filter(match => /\.(?:svg|png|jpe?g|gif|webp|avif)(?:[?#]|$)/i.test(match[1]));
  const refs = [
    ...text.matchAll(/!\[[^\]]*\]\(\s*<?([^\s)>]+)>?(?:\s+[^)]*)?\)/g),
    ...text.matchAll(/\bsrc\s*=\s*["']([^"']+)["']/g),
    ...imports,
  ];
  for (const match of refs) {
    const originalRef = match[1];
    const ref = originalRef.split(/[?#]/, 1)[0];
    if (!ref || /^(?:[a-z][a-z\d+.-]*:|\/\/|#|data:)/i.test(ref)) continue;
    let decoded;
    try { decoded = decodeURIComponent(ref); } catch { warnings.push(`Invalid asset URL in ${rel}: ${ref}`); continue; }
    const absolute = decoded.startsWith('/');
    const asset = path.resolve(source, absolute ? '.' + decoded : path.join(path.dirname(rel), decoded));
    const target = path.resolve(absolute ? path.join(preview, 'generated-static') : docs, absolute ? '.' + decoded : path.join(path.dirname(rel), decoded));
    if (!inside(source, asset) || !inside(absolute ? path.join(preview, 'generated-static') : docs, target)) {
      warnings.push(`Asset escapes its root in ${rel}: ${ref}`); continue;
    }
    const assetData = await readOptional(asset);
    if (assetData) await generated(target, assetData);
    else if (absolute) {
      text = text.split(originalRef).join(`https://developers.uniswap.org${originalRef}`);
      warnings.push(`Using the official image URL for an asset missing from content in ${rel}: ${ref}`);
    } else warnings.push(`Asset not found under content in ${rel}: ${ref}`);
  }
  await generated(path.join(docs, rel), Buffer.from(text, 'utf8'));
}

async function metadata(dir) {
  for (const root of [translations, source]) {
    const file = path.join(root, dir, 'meta.json');
    const data = await readOptional(file);
    if (data) {
      try { return JSON.parse(data); } catch (e) { throw new Error(`Invalid navigation metadata ${file}: ${e.message}`); }
    }
  }
  return {};
}
const originalUrl = route => `https://developers.uniswap.org/docs/${route.replace(/(^\/|\/$)/g, '').replace(/\/index$/, '')}`;
const labelFor = name => name.replace(/[-_]/g, ' ');
async function navigation(dir = '') {
  const meta = await metadata(dir);
  const listed = Array.isArray(meta.pages) ? meta.pages : [];
  const candidates = new Set();
  for (const root of [source, translations]) {
    for (const entry of await entries(path.join(root, dir))) {
      if (entry.isDirectory()) candidates.add(entry.name);
      else if (entry.isFile() && entry.name.endsWith('.mdx')) candidates.add(entry.name.slice(0, -4));
    }
  }
  const ordered = [...listed, ...[...candidates].filter(x => !listed.includes(x)).sort()];
  const result = [];
  for (const entry of ordered) {
    if (typeof entry !== 'string') { warnings.push(`Unsupported navigation entry in ${dir || '/'}: ${JSON.stringify(entry)}`); continue; }
    if (/^---.*---$/.test(entry)) { result.push({ type: 'html', value: `<span>${entry.slice(3, -3).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</span>`, className: 'menu__list-item' }); continue; }
    const link = entry.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      let href = link[2];
      if (href.startsWith('/')) href = `https://developers.uniswap.org${href}`;
      if (/^https?:\/\//.test(href)) result.push({ type: 'link', label: link[1], href });
      else warnings.push(`Unsupported navigation link in ${dir || '/'}: ${entry}`);
      continue;
    }
    if (!/^[\w.-]+$/.test(entry) || entry === '.' || entry === '..') { warnings.push(`Unsupported navigation entry in ${dir || '/'}: ${entry}`); continue; }
    const rel = posix(path.join(dir, entry));
    const sourceFile = await readOptional(path.join(source, rel + '.mdx'));
    if (translatedSet.has(rel)) result.push({ type: 'doc', id: rel });
    else if (sourceFile) result.push({ type: 'link', label: `${labelFor(entry)}（英文）`, href: originalUrl(rel) });
    const subEntries = [...await entries(path.join(source, rel)), ...await entries(path.join(translations, rel))];
    // Asset directories are not documentation categories.
    if (subEntries.some(x => x.name === 'meta.json' || (x.isFile() && x.name.endsWith('.mdx')) || x.isDirectory() && x.name !== 'images')) {
      const children = await navigation(rel);
      if (children.length) {
        const childMeta = await metadata(rel);
        result.push({ type: 'category', label: childMeta.title || labelFor(entry), items: children, collapsed: true });
      }
    } else if (!sourceFile && !translatedSet.has(rel) && listed.includes(entry)) warnings.push(`Navigation target not found: ${rel}`);
  }
  return result;
}
const sidebar = await navigation();
await generated(path.join(preview, 'sidebars.generated.cjs'), Buffer.from('// Generated by scripts/prepare-content.mjs; do not edit.\nmodule.exports = ' + JSON.stringify({ docs: sidebar }, null, 2) + ';\n'));
const routes = translated.map(rel => '/docs/' + rel.slice(0, -4).replace(/(^|\/)index$/, '').replace(/\/$/, ''));
await generated(path.join(preview, 'src/generated/routes.json'), Buffer.from(JSON.stringify(routes, null, 2) + '\n'));
for (const key of Object.keys(oldManifest)) if (!current.has(key)) warnings.push(`Previously generated file remains: ${key}`);
console.log(`Prepared ${translated.length} translated pages; ${warnings.length} warnings.`);
for (const warning of warnings) console.warn(`Warning: ${warning}`);
