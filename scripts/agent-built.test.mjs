import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

test('discover and use the exact downloadable CLI offline with the public examples',async()=>{
  const read = path => readFile(resolve('dist',path),'utf8');
  const index = await read('llms.txt');
  const metadata = JSON.parse(await read('agent.json'));
  for (const [file,entry] of Object.entries(metadata.files)) {
    assert.ok(index.includes('/'+file+')'));
    assert.equal(createHash('sha256').update(await read(file)).digest('hex'),entry.sha256);
  }
  for(const locale of ['ru','en','zh']){
    const html = await read(locale+'/index.html');
    for (const name of ['SKILL.md','actoglyph.mjs','llms.txt','agent.json']) assert.ok(html.includes('/'+name+'"'));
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
