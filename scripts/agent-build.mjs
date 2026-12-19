import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { getStaticPaths } from '../src/example-files.js';

const dist = resolve('public');
const { outputFiles } = await build({entryPoints:['bin/actoglyph.mjs'],bundle:true,format:'esm',platform:'node',target:'node22',write:false,legalComments:'inline'});
const cli = outputFiles[0].contents;
const skill = await readFile('skills/actoglyph/SKILL.md');
await writeFile(resolve(dist,'actoglyph.mjs'),cli);
await writeFile(resolve(dist,'SKILL.md'),skill);
const examples = new Map((await getStaticPaths()).map(entry => ['examples/'+entry.params.file+'.json',Buffer.from(entry.props.body)]));
const files = {};
for (const path of ['actoglyph.mjs','SKILL.md','examples/auto-actoglyph.json','examples/manual-actoglyph.json','schema/bridge.schema.json','schema/contract-association.schema.json','schema/handoff.schema.json']) {
  const bytes = examples.get(path) ?? await readFile(resolve(dist,path));
  files[path] = {bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
}
await writeFile(resolve(dist,'agent.json'),JSON.stringify({
  name:'Actoglyph',formerly:'DFC Bridge', source:'https://github.com/Poliklot/dfc-bridge',
  skill:'SKILL.md', runtime:'node >=22.23.4', cli:'actoglyph.mjs',
  commands:['demo auto','demo manual','inspect','inspect <bridgeKey>','plan','plan <bridgeKey>','bind'],
  input:'stdin JSON', output:'stdout JSON',maxBytes:2097152, network:false, writes:false,
  exits:{0:'linked',1:'partial-or-unverified',2:'rejected'},runtimeApproval:false,files
},null,2)+'\n');
