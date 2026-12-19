import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createContractAssociation, readHandoffBundle } from '../validator/contract-association.mjs';
import { inspectForAgent } from '../validator/behavior.mjs';
import source from '../validator/examples/template-source-contract.valid.json' with {type:'json'};
import consumer from '../validator/examples/template-consumer-contract.valid.json' with {type:'json'};

const cli = (args,input='') => spawnSync(process.execPath,['bin/actoglyph.mjs',...args],{input,encoding:'utf8',maxBuffer:3*1024*1024});
const run = (args,input) => {
  const out=cli(args,input);
  assert.equal(out.status,0,out.stderr);
  return JSON.parse(out.stdout);
};
const demo = run(['demo','auto']);
test('standalone CLI binds explicit contexts, supplies an index and scopes a card to exact identities',async()=>{
  for (const mode of ['manual','auto']) {
    const bundle=run(['demo',mode]);
    const {snapshot, contract, association}=bundle;
    assert.deepEqual(run(['bind'],JSON.stringify({snapshot,contract,contexts:association.contexts})),bundle);
    const text=JSON.stringify(bundle);
    const index=run(['inspect'],text);
    assert.deepEqual(index.identities,['home','hero','contact']);
    assert.equal(index.handoffReady,false);
    const hero=run(['inspect','hero'],text).card;
    assert.equal(hero.machines[0].machine.transitions[0].to,mode==='auto'?'loading':'failed');
    assert.equal(hero.motion[0].reducedMotion,'Show static loading text');
    assert.equal(hero.data.length,1);
    const contact=run(['inspect','contact'],text).card;
    assert.equal(contact.questions[0].blocking,true);
    assert.equal(contact.instances.length,2);
    assert.equal(contact.instances[0].component.id,'10:1');
    assert.deepEqual(contact.machines,[]);
  }
});
test('reject stale, unknown and oversized input without emitting a usable card',()=>{
  for (const [args,input] of [
    [['inspect','Contact'],JSON.stringify(demo)],
    [['inspect'],JSON.stringify(demo).replace('support-2','support-9')],
    [['inspect'],Buffer.from([255])], [['inspect'],' '.repeat(2097153)],
    [['bind'],JSON.stringify(demo)], [['demo','other'],'']
  ]) {
    const out=cli(args,input);
    assert.equal(out.status,2);
    assert.equal(out.stdout,'');
    assert.equal(JSON.parse(out.stderr).handoffReady,false);
  }
});
test('SPEC-24 pinned template supplied explicitly, no automatic follow or stale value',async()=>{
  const {snapshot,association:{contexts}}=demo;
  const {association}=await createContractAssociation(snapshot,consumer,{contexts});
  const input={snapshot,contract:consumer,association};
  assert.equal((await inspectForAgent(input,'contact')).card.inherited.status,'missing');
  const verified=await inspectForAgent(input,'contact',source);
  assert.equal(verified.card.inherited.status,'pinned');
  assert.equal(verified.card.inherited.value.id,'contact-state');
  assert.equal((await inspectForAgent(input,'contact',consumer)).card.inherited.status,'stale');
  assert.equal((await readHandoffBundle(input)).report.handoffReady,false);
});

import { sealHandoff } from '../validator/handoff.mjs';
import { planForAgent } from '../validator/agent-plan.mjs';
async function revise(edit) {
  const bundle=structuredClone(demo);
  edit(bundle.contract.bridge,bundle.snapshot);
  bundle.snapshot=await sealHandoff(bundle.snapshot);
  bundle.association=(await createContractAssociation(bundle.snapshot,bundle.contract,{contexts:bundle.association.contexts})).association;
  return bundle;
}
test('plan keeps exact question IDs, contexts, shared component and local exceptions',async()=>{
  const plan=run(['plan'],JSON.stringify(demo));
  assert.deepEqual(plan.destinations,[{ref:'contact',field:'action',sourceId:'10:1',localOverride:false,questionIds:['contact-action'],
    status:'review-existing',affected:[{contextId:'home-wide',nodeId:'10:3'},{contextId:'home-narrow',nodeId:'10:6'}]}]);
  const edited=await revise((b,s)=>{
    const node=s.nodes.find(n=>n.id==='10:3');
    node.name='Contact [control]';node.tags={control:[true]};
    b.openQuestions.push({...b.openQuestions[0],id:'review-two'});
  });
  const result=await planForAgent(edited);
  assert.equal(result.destinations.length,2);
  assert.equal(result.destinations[0].status,'candidate');
  assert.equal(result.destinations[1].status,'reconcile');
  assert.equal(result.destinations[1].affected.length,1);
  assert.deepEqual(result.overlaps[0].ids,['contact-action','review-two']);
  assert.equal(result.runtime,'not-checked');
  assert.equal(cli(['plan','bad'],JSON.stringify(demo)).status,2);
  edited.contract.bridge.openQuestions[0].question='renamed';
  await assert.rejects(planForAgent(edited));
});
