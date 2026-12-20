import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import registry from '../server.json' with {type:'json'};
import pkg from '../packaging/npm/package.json' with {type:'json'};

test('install the exact public tarball offline and run the registry command', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'actoglyph-install-'));
  t.after(() => rm(cwd, {recursive:true, force:true}));
  const archive = resolve('build/tools', pkg.name+'-'+pkg.version+'.tgz');
  assert.deepEqual(await readFile('public/actoglyph.tgz'), await readFile(archive));
  const files = execFileSync('tar', ['-tzf', archive], {encoding:'utf8'}).trim().split('\n');
  assert.deepEqual(files.sort(), ['LICENSE','README.md','actoglyph-mcp.mjs','actoglyph.mjs','package.json','run.mjs'].map(f=>'package/'+f));
  const [entry] = registry.packages;
  assert.equal(registry.name, pkg.mcpName);
  assert.equal(registry.version, pkg.version);
  assert.equal(entry.identifier, pkg.name);
  assert.equal(entry.version, pkg.version);
  assert.equal(entry.registryType, 'npm');
  assert.equal(entry.transport.type, 'stdio');
  assert.equal(entry.packageArguments[1].isRequired, true);
  assert.equal(pkg.scripts, undefined);
  assert.equal(pkg.dependencies, undefined);
  await writeFile(resolve(cwd,'package.json'), '{}');
  execFileSync('npm', ['install','--offline','--ignore-scripts','--no-fund','--no-audit',archive], {cwd});
  for (const file of ['actoglyph.mjs','actoglyph-mcp.mjs']) {
    assert.deepEqual(await readFile(resolve(cwd,'node_modules/actoglyph',file)), await readFile(resolve('public',file)));
  }
  const command = resolve(cwd, 'node_modules/.bin/actoglyph');
  const demo = execFileSync(command, ['demo','auto'], {cwd});
  const plan = JSON.parse(execFileSync(command, ['plan'], {cwd, input:demo}));
  assert.equal(plan.work.units.find(u=>u.ref==='contact').eligibility, 'blocked');
  const file = resolve(cwd, 'example with spaces.json');
  await writeFile(file, demo);
  const args = entry.packageArguments.map(arg=>arg.value ?? file);
  const client = new Client({name:'package-test',version:pkg.version});
  try {
    await client.connect(new StdioClientTransport({command,args,cwd}));
    assert.equal(client.getServerVersion().version, pkg.version);
    assert.deepEqual((await client.listTools()).tools.map(t=>t.name).sort(),
      ['actoglyph_draft','actoglyph_index','actoglyph_inspect','actoglyph_plan']);
    const index = () => client.callTool({name:'actoglyph_index', arguments:{}});
    assert.equal((await index()).structuredContent.digest, plan.digest);
    await writeFile(file, '{}');
    assert.equal((await index()).isError, true);
  } finally { await client.close(); }
});

test('both plugin catalogs ship the reviewed skill from the same directory', async () => {
  const json = async file => JSON.parse(await readFile(file, 'utf8'));
  for (const [catalog, manifest] of [
    ['.agents/plugins/marketplace.json', '.codex-plugin/plugin.json'],
    ['.claude-plugin/marketplace.json', '.claude-plugin/plugin.json']
  ]) {
    const {name,plugins:[plugin]} = await json(catalog);
    assert.equal(name, 'poliklot-actoglyph');
    assert.equal(plugin.name, pkg.name);
    const dir = plugin.source.path ?? plugin.source;
    assert.equal(dir, './skills');
    const config = await json(resolve(dir,manifest));
    assert.equal(config.version, pkg.version);
    assert.equal(config.name, pkg.name);
    const skill = Array.isArray(config.skills) ? config.skills[0] : config.skills+plugin.name;
    assert.equal(resolve(dir,skill), resolve('skills/actoglyph'));
    assert.match(await readFile(resolve(dir,skill,'SKILL.md'),'utf8'), /^---\nname: actoglyph\n/);
  }
});

test('the MCPB file picker binds the packaged server to one operator-selected file', async t => {
  const cwd = await mkdtemp(resolve(tmpdir(), 'actoglyph-bundle-'));
  t.after(() => rm(cwd, {recursive:true, force:true}));
  const archive = 'public/actoglyph.mcpb';
  assert.deepEqual(execFileSync('unzip',['-Z1',archive],{encoding:'utf8'}).trim().split('\n').sort(),
    ['LICENSE','actoglyph-mcp.mjs','manifest.json']);
  execFileSync('unzip',['-q', archive,'-d',cwd]);
  const manifest = JSON.parse(await readFile(resolve(cwd,'manifest.json'),'utf8'));
  assert.equal(manifest.version, pkg.version);
  assert.equal(manifest.user_config.bundle.type, 'file');
  assert.equal(manifest.user_config.bundle.required, true);
  assert.deepEqual(await readFile(resolve(cwd,manifest.server.entry_point)), await readFile('public/actoglyph-mcp.mjs'));
  const file = resolve(cwd, 'local design.json');
  await writeFile(file, execFileSync(process.execPath,['public/actoglyph.mjs','demo','manual']));
  const {command,args} = manifest.server.mcp_config;
  const client = new Client({name:'mcpb-test',version:pkg.version});
  try {
    await client.connect(new StdioClientTransport({command,cwd,
      args:args.map(a=>a.replace('${__dirname}',cwd).replace('${user_config.bundle}',file))}));
    const result = await client.callTool({name:'actoglyph_inspect',arguments:{bridgeKey:'hero'}});
    assert.equal(result.structuredContent.card.machines[0].machine.transitions[0].to, 'failed');
  } finally { await client.close(); }
});
