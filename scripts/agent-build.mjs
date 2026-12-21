import { usage } from '../bin/usage.mjs';
import { repository } from '../src/product.mjs';
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import pkg from '../packaging/npm/package.json' with {type:'json'};
import { copyFile,readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { getStaticPaths } from '../src/example-files.js';

const dist = resolve('public');
for (const name of ['actoglyph.mjs','actoglyph-mcp.mjs']) {
  const {outputFiles,metafile}=await build({
    entryPoints:['bin/'+name],bundle:true,format:'esm',platform:'node',target:'node22',
    write:false,metafile:true,legalComments:'inline',
    banner:name==='actoglyph-mcp.mjs'?{js:"import {createRequire} from 'node:module'; const require=createRequire(import.meta.url);"}:{}
  });
  const dependencies=new Set(Object.keys(metafile.inputs).map(file=>file.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//u)?.[1]).filter(Boolean));
  const notices=[];
  for (const dir of [...dependencies].sort()) {
    const license=await readFile(resolve(dir,'LICENSE'),'utf8');
    notices.push([dir,license].join('\n').replace(/^/gmu,'// '));
  }
  const contents = [outputFiles[0].text.trimEnd(), ...notices].join('\n\n')+'\n';
  await writeFile(resolve(dist,name),contents);
  if (name==='actoglyph.mjs' && process.argv.includes('--sync-skill')) {
    await writeFile(resolve('skills/actoglyph/scripts',name),contents);
    await writeFile('skills/actoglyph/LICENSE',await readFile('LICENSE'));
  }
}
// The installed skill ships its CLI. The standalone downloads are flat.
const skill = (await readFile('skills/actoglyph/SKILL.md','utf8'))
  .replace(/^Use a trusted installation .*$/mu, 'Use Node.js 22.23.4 or newer. Download actoglyph.mjs beside this guide. Verify both SHA-256 digests against a trusted [agent.json](./agent.json). Run from the download directory. The CLI works offline.')
  .replaceAll('scripts/actoglyph.mjs','actoglyph.mjs');
await writeFile(resolve(dist,'SKILL.md'),skill);
execFileSync('python3',['scripts/package-tools.py'],{stdio:'inherit'});
await copyFile('build/tools/actoglyph-'+pkg.version+'.tgz',resolve(dist,'actoglyph.tgz'));
await copyFile('build/tools/actoglyph.mcpb',resolve(dist,'actoglyph.mcpb'));
const examples = new Map((await getStaticPaths()).map(entry => ['examples/'+entry.params.file+'.json',Buffer.from(entry.props.body)]));
const files = {};
for (const path of ['actoglyph.tgz','actoglyph.mcpb','actoglyph.mjs','actoglyph-mcp.mjs','SKILL.md','examples/auto-actoglyph.json','examples/manual-actoglyph.json','schema/bridge.schema.json','schema/contract-association.schema.json','schema/handoff.schema.json']) {
  const bytes = examples.get(path) ?? await readFile(resolve(dist,path));
  files[path] = {bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
}
await writeFile(resolve(dist,'agent.json'),JSON.stringify({
  name:'Actoglyph',formerly:'DFC Bridge', source:repository,
  skill:'SKILL.md', skillIndex:'.well-known/agent-skills/index.json', cli:'actoglyph.mjs',
  packages:{version:pkg.version,npm:pkg.name+'@'+pkg.version,npmArchive:'actoglyph.tgz',mcpb:'actoglyph.mcpb'},
  marketplaces:{codex:repository+'/blob/main/.agents/plugins/marketplace.json',claudeCode:repository+'/blob/main/.claude-plugin/marketplace.json',plugin:'actoglyph@poliklot-actoglyph'},
  mcp:{name:pkg.mcpName,registry:'https://registry.modelcontextprotocol.io/v0.1/servers?search=actoglyph',
    listing:'https://mcpservers.org/servers/poliklot/actoglyph',
    npx:{command:'npx',args:['-y',pkg.name+'@'+pkg.version,'mcp','<absolute-bundle-path>']},
    server:'actoglyph-mcp.mjs',transport:'stdio',command:'node',args:['actoglyph-mcp.mjs','<bundle.json>'],
    tools:['actoglyph_index','actoglyph_plan','actoglyph_inspect','actoglyph_draft'],readOnly:true},
  ...usage, files
},null,2)+'\n');
