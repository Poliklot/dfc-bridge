import { projectPath, repository } from '../src/product.mjs';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
// Both legacy paths are served from Poliklot/poliklot.github.io.
const output = join(root, 'legacy-dist', 'bridge-design-methodology');
const canonical = `https://poliklot.github.io${projectPath}/`;
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
if (!existsSync(join(dist, 'ru', 'index.html'))) throw new Error('Build the canonical site first.');

const hashes = {};
function redirects(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) redirects(file);
    else if (entry.name.endsWith('.html')) {
      const path = relative(dist, file).replaceAll('\\', '/');
      if (path.startsWith('pagefind/')) continue;
      const target = join(output, path);
      if (/^google[a-f0-9]+\.html$/u.test(path)) {
        cpSync(file, target);
        continue;
      }
      const destination = new URL(path.replace(/index\.html$/u, '') || 'ru/', canonical).href;
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Actoglyph</title><meta name="robots" content="noindex"><link rel="canonical" href="${destination}"><meta http-equiv="refresh" content="0;url=${destination}"></head><body><a href="${destination}">Continue to Actoglyph</a><script>location.replace(${JSON.stringify(destination)} + location.search + location.hash);</script></body></html>\n`);
      hashes[path] = createHash('sha256').update(readFileSync(target)).digest('hex');
    }
  }
}
redirects(dist);

// Machine readers need JSON, not an HTML redirect. Historic image URLs also
// remain usable. The built tree includes aliases for the renamed artwork.
for (const directory of ['schema', 'data', 'assets']) {
  if (!existsSync(join(dist, directory))) throw new Error(`Missing public ${directory}.`);
  cpSync(join(dist, directory), join(output, directory), { recursive: true });
}
for (const entry of readdirSync(join(dist, 'schema'))) {
  const source = readFileSync(join(dist, 'schema', entry));
  const copy = readFileSync(join(output, 'schema', entry));
  if (!source.equals(copy)) throw new Error(`Legacy schema differs: ${entry}`);
  const schema = JSON.parse(copy);
  if (schema.$id !== `https://poliklot.github.io/bridge-design-methodology/schema/${entry}`) {
    throw new Error(`Published schema identity changed: ${entry}`);
  }
  hashes[`schema/${entry}`] = createHash('sha256').update(copy).digest('hex');
}
writeFileSync(join(output, 'compatibility.json'), JSON.stringify({ canonical, version, hashes }, null, 2) + '\n');
writeFileSync(join(output, 'README.md'), `# Actoglyph legacy URL compatibility\n\nGenerated from ${repository} with npm run build:legacy. The contract version is ${version}. This directory preserves published URLs.\n\nHTML routes redirect to ${canonical}, preserving query and fragment. Schema identifiers and JSON/image endpoints remain stable. Refresh this subtree from the next canonical release if those contracts change.\n`);
// The second site also published a downloadable agent kit. Keep every file
// listed in its manifest available at the same relative URL and byte hash.
const previous = join(root, 'legacy-dist', 'dfc-bridge');
cpSync(output, previous, { recursive: true });
const agent = JSON.parse(readFileSync(join(dist, 'agent.json'), 'utf8'));
cpSync(join(dist, '.well-known'), join(previous, '.well-known'), { recursive: true });
for (const name of readdirSync(dist)) {
  if (/^(?:agent\.json|llms\.txt|examples|key-\d+\.webp|sitemap-[\w-]+\.xml)$/u.test(name) || Object.hasOwn(agent.files, name)) {
    cpSync(join(dist, name), join(previous, name), { recursive: true });
  }
}
for (const [file, { sha256 }] of Object.entries(agent.files)) {
  const digest = createHash('sha256').update(readFileSync(join(previous, file))).digest('hex');
  if (digest !== sha256) throw new Error(`Legacy agent asset differs: ${file}`);
}
console.log(`Verified ${Object.keys(hashes).length} routes and schemas for both legacy sites and the agent kit.`);
