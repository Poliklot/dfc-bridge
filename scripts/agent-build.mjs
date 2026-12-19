import { repository } from '../src/product.mjs';
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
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
  await writeFile(resolve(dist,name),outputFiles[0].text+'\n'+notices.join('\n')+'\n');
}
// The project skill uses source paths. Downloadable tools and the ZIP are flat.
const skill = (await readFile('skills/actoglyph/SKILL.md','utf8'))
  .replace('`agent.json`','[agent.json](./agent.json)')
  .replaceAll('node bin/actoglyph.mjs','node actoglyph.mjs');
await writeFile(resolve(dist,'SKILL.md'),skill);
const examples = new Map((await getStaticPaths()).map(entry => ['examples/'+entry.params.file+'.json',Buffer.from(entry.props.body)]));
const files = {};
for (const path of ['actoglyph.mjs','actoglyph-mcp.mjs','SKILL.md','examples/auto-actoglyph.json','examples/manual-actoglyph.json','schema/bridge.schema.json','schema/contract-association.schema.json','schema/handoff.schema.json']) {
  const bytes = examples.get(path) ?? await readFile(resolve(dist,path));
  files[path] = {bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
}
await writeFile(resolve(dist,'agent.json'),JSON.stringify({
  name:'Actoglyph',formerly:'DFC Bridge', source:repository,
  skill:'SKILL.md', runtime:'node >=22.23.4', cli:'actoglyph.mjs',
  mcp:{server:'actoglyph-mcp.mjs',transport:'stdio',command:'node',args:['actoglyph-mcp.mjs','<bundle.json>'],
    tools:['actoglyph_index','actoglyph_plan','actoglyph_inspect','actoglyph_draft'],readOnly:true},
  commands:['demo auto','demo manual','inspect','inspect <bridgeKey>','plan','plan <bridgeKey>','bind','draft'],
  input:'stdin JSON', output:'stdout JSON',maxBytes:2097152, network:false, writes:false,
  exits:{0:'linked',1:'partial-or-unverified',2:'rejected'},runtimeApproval:false,files
},null,2)+'\n');
