import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp,readFile,mkdtemp,writeFile,rm,copyFile } from 'node:fs/promises';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

test('discover and use the exact downloadable CLI offline with the public examples',async()=>{
  const read = path => readFile(resolve('dist',path),'utf8');
  const index = await read('llms.txt');
  const metadata = JSON.parse(await read('agent.json'));
  assert.equal(metadata.mcp.listing,'https://mcpservers.org/servers/poliklot/actoglyph');
  assert.ok(index.includes(metadata.mcp.listing));
  assert.ok(index.includes(metadata.packages.npm+' plan'));
  for (const file of ['README.md','README.ru.md','packaging/npm/README.md']) {
    const intro = await readFile(file,'utf8');
    assert.ok(intro.includes('[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)]('+metadata.mcp.listing+')'),file);
    assert.ok(intro.includes(metadata.packages.npm),file);
  }
  const skill=await read(metadata.skill);
  assert.ok(skill.includes('](./agent.json)'));
  assert.ok(!skill.includes('node bin/'));
  assert.ok(skill.includes('node '+metadata.cli+' demo auto | node '+metadata.cli+' inspect hero'));
  for (const [file,entry] of Object.entries(metadata.files)) {
    assert.ok(index.includes('/'+file+')'));
    const body=await readFile(resolve('dist',file));
    assert.equal(Buffer.byteLength(body),entry.bytes);
    assert.equal(createHash('sha256').update(body).digest('hex'),entry.sha256);
  }
  assert.ok(index.includes('/'+metadata.skillIndex+')'));
  const {files} = JSON.parse(await readFile('src/content/docs/.bridge-generated.json','utf8'));
  for (const file of files) {
    const html = await read(file.replace(/\.md$/u, '/index.html'));
    assert.ok(html.includes('type="text/markdown" href="') && html.includes('/markdown/'+file+'"'),file);
    assert.match(await read('markdown/'+file),/^# .+/u);
  }
  for(const locale of ['ru','en','zh']){
    const guide = await read('markdown/'+locale+'/start/figma-handoff.md');
    assert.ok(index.includes('/'+locale+'/start/figma-handoff/)'));
    assert.ok(guide.includes('--skill actoglyph --agent codex --copy --rename figma-handoff-actoglyph'));
    assert.ok(guide.includes('node "$CLI" demo auto | node "$CLI" plan'));
    assert.ok(guide.includes('contact-action'));
    assert.ok(guide.includes(metadata.packages.npm));
    assert.ok(guide.includes('node "$CLI" bind < source.json > bundle.json'));
    // Claude renames its owner-repo cache to the marketplace name. On a
    // case-insensitive volume a case-only rename can remove the source.
    assert.ok(guide.includes('claude plugin marketplace add poliklot/actoglyph --sparse .claude-plugin skills'));
    assert.ok(guide.includes('claude plugin install '+metadata.marketplaces.plugin));

    const html = await read(locale+'/index.html');
    assert.match(html,/<link [^>]*rel="describedby"[^>]*href="[^"]*\/agent\.json"/u);
    assert.match(html,/<link [^>]*rel="help"[^>]*href="[^"]*\/llms\.txt"/u);
    for (const name of ['SKILL.md','actoglyph.mjs','actoglyph-mcp.mjs','llms.txt','agent.json']) assert.ok(html.includes('/'+name+'"'));
  }
  const run = (args,input) => JSON.parse(execFileSync(process.execPath,[resolve('dist',metadata.cli), ...args], {cwd:tmpdir(),input,encoding:'utf8'}));
  for (const mode of ['manual','auto']) {
    const input=await read('examples/'+mode+'-actoglyph.json');
    assert.deepEqual(run(['demo',mode]),JSON.parse(input));
    assert.equal(run(['plan'],input).destinations[0].affected.length,2);
    assert.equal(run(['inspect','hero'],input).card.machines[0].machine.transitions[0].to,mode==='auto'?'loading':'failed');
    assert.equal(run(['inspect','contact'],input).card.questions[0].id,'contact-action');
  }
});

test('the installed Figma handoff skill works with just its declared files', async t => {
  const clean = await mkdtemp(resolve(tmpdir(), 'actoglyph-skill-'));
  t.after(() => rm(clean, {recursive:true, force:true}));
  await cp('skills/actoglyph', clean, {recursive:true});
  const script = 'scripts/actoglyph.mjs';
  const guide = await readFile(resolve(clean,'SKILL.md'), 'utf8');
  const manifest = JSON.parse(await readFile('dist/agent.json','utf8'));
  const directory = JSON.parse(await readFile(resolve('dist',manifest.skillIndex),'utf8'));
  assert.equal(directory.$schema,'https://schemas.agentskills.io/discovery/0.2.0/schema.json');
  const [entry] = directory.skills;
  assert.equal(entry.name, 'actoglyph');
  assert.equal(entry.type, 'archive');
  assert.ok(guide.includes('description: '+entry.description+'\n'));
  assert.match(entry.url,/^actoglyph-[a-f0-9]{16}\.zip$/u);
  const archive = resolve('dist/.well-known/agent-skills',entry.url);
  assert.equal('sha256:'+createHash('sha256').update(await readFile(archive)).digest('hex'),entry.digest);
  const members = execFileSync('unzip',['-Z1',archive],{encoding:'utf8'}).trim().split('\n');
  assert.deepEqual(members,['SKILL.md','LICENSE',script]);
  for (const file of members) {
    const bytes = execFileSync('unzip',['-p',archive,file],{maxBuffer:2*1024*1024});
    assert.deepEqual(bytes,await readFile(resolve(clean,file)));
  }
  assert.match(guide, /^---\nname: actoglyph\ndescription: .*Figma.*handoff/u);
  assert.ok(guide.includes('node '+script+' demo auto | node '+script+' inspect hero'));
  assert.ok(!guide.includes('node bin/'));
  assert.deepEqual(await readFile(resolve(clean,script)), await readFile('dist/actoglyph.mjs'),
    'Refresh the portable CLI with node scripts/agent-build.mjs --sync-skill');
  assert.deepEqual(await readFile(resolve(clean,'LICENSE')), await readFile('LICENSE'));
  const run = (args, input) => JSON.parse(execFileSync(process.execPath, [script,...args], {
    cwd:clean, input, encoding:'utf8', env:{}
  }));
  const help = run(['--help']);
  for (const [key,value] of Object.entries(help)) assert.deepEqual(manifest[key], value);
  const [demo,inspect] = help.example;
  const bundle = JSON.stringify(run(demo));
  assert.equal(run(inspect,bundle).card.machines[0].machine.transitions[0].to,'loading');
  const units = run(['plan'],bundle).work.units;
  assert.equal(units.find(u=>u.ref==='hero').eligibility,'scoped-work');
  assert.equal(units.find(u=>u.ref==='contact').eligibility,'blocked');
});

test('standalone MCP discovers tools, scopes one file and refuses stale data',async t=>{
  const dir=await mkdtemp(resolve(tmpdir(),'actoglyph-mcp-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const {mcp}=JSON.parse(await readFile('dist/agent.json','utf8'));
  const server=resolve(dir,mcp.server),file=resolve(dir,'design.json');
  await copyFile(resolve('dist',mcp.server),server);
  await copyFile('dist/examples/auto-actoglyph.json',file);
  const transport=new StdioClientTransport({command:process.execPath,args:[server,file],cwd:dir});
  const client=new Client({name:'actoglyph-test',version:'0.1.0'});
  try {
    await client.connect(transport);
    const {tools}=await client.listTools();
    assert.deepEqual(tools.map(t=>t.name).sort(),mcp.tools.sort());
    assert(tools.every(t=>t.annotations.readOnlyHint && !t.annotations.openWorldHint));
    const call=(name,args={})=>client.callTool({name,arguments:args});
    const index=(await call('actoglyph_index')).structuredContent;
    assert(index.identities.includes('hero'));
    const card=await call('actoglyph_inspect',{bridgeKey:'hero'});
    assert.deepEqual(JSON.parse(card.content[0].text),card.structuredContent);
    assert.equal(card.structuredContent.digest,index.digest);
    assert.equal(card.structuredContent.card.machines[0].machine.transitions[0].to,'loading');
    const plan=(await call('actoglyph_plan')).structuredContent;
    assert.equal(plan.work.units.find(u=>u.ref==='contact').eligibility,'blocked');
    const guard={digest:plan.digest,snapshotRevision:plan.snapshotRevision};
    assert.deepEqual((await call('actoglyph_plan',guard)).structuredContent,plan);
    assert.equal((await call('actoglyph_plan',{...guard,digest:'0'.repeat(64)})).isError,true);
    const machine=structuredClone(card.structuredContent.card.machines[0].machine);
    machine.transitions[0].to='failed';
    const proposal={bridgeKey:'hero',expectedDigest:index.digest,snapshotRevision:index.snapshotRevision,
      revision:'support-3',module:'interaction',record:machine};
    const preview=(await call('actoglyph_draft',proposal)).structuredContent;
    assert.equal(preview.previewOnly,true);
    assert.equal(preview.previousDigest,index.digest);
    assert.equal(preview.card.machines[0].machine.transitions[0].to,'failed');
    assert.equal((await call('actoglyph_index')).structuredContent.digest,index.digest);
    assert.equal((await call('actoglyph_draft',{...proposal,expectedDigest:preview.digest})).isError,true);
    assert.equal((await call('actoglyph_inspect',{bridgeKey:'hero',path:'any'})).isError,true);
    assert.equal((await call('actoglyph_inspect',{bridgeKey:'unknown'})).isError,true);
    await writeFile(file,await readFile('dist/examples/manual-actoglyph.json'));
    assert.equal((await call('actoglyph_index')).isError,true);
    await rm(file);
    assert.equal((await call('actoglyph_plan')).isError,true);
  } finally { await client.close(); }
});

test('SPEC-29 packaged MCP matches one supplied answer without retaining it',async t=>{
  const dir=await mkdtemp(resolve(tmpdir(),'actoglyph-answer-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const cli=resolve('dist/actoglyph.mjs');
  const run=(args,input)=>JSON.parse(execFileSync(process.execPath,[cli,...args],{cwd:dir,input:JSON.stringify(input),encoding:'utf8'}));
  const bundle=JSON.parse(await readFile('dist/examples/auto-actoglyph.json','utf8'));
  const {contract,snapshot,association:{contexts}}=bundle;
  const {transferId,contractRevision}=contract.bridge.lifecycle;
  const {field,ref,sourceId,affected}=run(['plan'],bundle).destinations[0];
  const q=contract.bridge.openQuestions[0];
  const decision=JSON.stringify({transferId,contractRevision,snapshotRevision:snapshot.revision,questionId:q.id,
    owner:q.owner,field,ref,sourceId,affected,answer:'Open the contact form.'});
  q.status='answered';
  q.decisionLink='urn:sha256:'+createHash('sha256').update(decision).digest('hex');
  const revised=run(['bind'],{contract,snapshot,contexts});
  const file=resolve(dir,'design.json');
  await writeFile(file,JSON.stringify(revised));
  const client=new Client({name:'actoglyph-test',version:'0.1.0'});
  try {
    await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('dist/actoglyph-mcp.mjs'),file],cwd:dir}));
    const read=async args=>(await client.callTool({name:'actoglyph_plan',arguments:args})).structuredContent;
    const plan=await read({decision});
    assert.deepEqual(plan,run(['plan'],{bundle:revised,decision}));
    assert.equal(plan.answers[0].evidence,'matched');
    assert.equal(plan.destinations.length,0);
    assert.equal(plan.runtime,'not-checked');
    assert.equal((await read({decision:decision+' '})).answers[0].reason,'decision-digest');
    assert.equal((await read({})).answers[0].evidence,'unavailable');
  } finally {await client.close();}
});
