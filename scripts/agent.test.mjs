import { createHash } from 'node:crypto';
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
  const shared=runAllowPartial(['plan','contact'],{bundle:input,reference:source});
  assert.equal(shared.inherited[0].status,'pinned');
  assert.equal(shared.inherited[0].value.id,'contact-state');
  assert.equal((await planForAgent(input,{key:'contact',reference:consumer})).inherited[0].status,'stale');
  assert.equal(shared.questions[0].status,'open');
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
test('SPEC-27-T01 T03 T07 plan keeps exact question IDs, contexts, shared component and local exceptions',async()=>{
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

test('SPEC-27-T02 T04 T06 absent source, lost owner and incomplete scope never imply shared coverage',async()=>{
  const edited=await revise((b,s)=>{
    const main=s.dependencies.find(n=>n.id==='10:1');
    main.name='Button';main.tags={};
  });
  const result=await planForAgent(edited);
  assert.deepEqual(result.destinations.map(d=>d.affected.map(item=>item.nodeId)),[['10:3'],['10:6']]);
  assert.ok(result.destinations.every(d=>d.sourceId===null && d.questionIds.length===0));
  assert.equal(result.handoffReady,false);
  await assert.rejects(revise(b=>{b.openQuestions[0].owner=null;}));
  const partial=await revise((b,s)=>{s.scope.completeness='partial';});
  const plan=await planForAgent(partial);
  assert.equal(plan.scope.completeness,'partial');
  assert.equal(plan.handoffReady,false);
  assert.deepEqual(plan.destinations[0].affected.map(row=>row.nodeId),['10:3','10:6']);
});

function runAllowPartial(args,obj) {
  const out=cli(args,JSON.stringify(obj));
  assert.ok([0,1].includes(out.status),out.stderr);
  return JSON.parse(out.stdout);
}
test('plan reuses exact targets, preserves competing values and treats an external URL as unavailable',async()=>{
  const edited=await revise((b,s)=>{
    for (const id of ['10:3','10:6']) {
      const node=s.nodes.find(n=>n.id===id);
      const action=id==='10:3'?'modal:one':'modal:two';
      node.name='Contact [control] [action='+action+']';node.tags={control:[true],action:[action]};
    }
    Object.assign(b.openQuestions[0],{status:'answered',decisionLink:'https://example.invalid/answer'});
  });
  const result=await planForAgent(edited);
  assert.equal(result.destinations.length,0);
  assert.deepEqual(result.resolved.map(item=>item.value),['modal:one','modal:two']);
  assert.deepEqual(result.conflicts[0].records,[0,1]);
  assert.equal(result.answers[0].evidence,'unavailable');
  assert.equal(result.runtime,'not-checked');
});

test('plan follows explicit dependencies through cycles, preserves unrelated work and never grants runtime approval',async()=>{
  const units=plan=>new Map(plan.work.units.map(u=>[u.ref,u]));
  const base=units(await planForAgent(demo));
  assert.equal(base.get('contact').eligibility,'blocked');
  assert.equal(base.get('hero').eligibility,'scoped-work');
  const linked=await revise(b=>{
    const m=b.interaction.stateMachines[0];
    m.transitions[0].event={type:'click',source:'contact'};
    m.transitions[1].event={type:'retry',source:'hero'};
  });
  const result=await planForAgent(linked);
  assert.equal(units(result).get('home').eligibility,'scoped-work');
  assert.equal(units(result).get('hero').eligibility,'blocked');
  assert.equal(units(result).get('hero').reasons[0].via,'support-availability');
  assert.equal(units(result).get('support-availability').reasons[0].via,'contact');
  assert.equal(result.work.coverage,'declared-edges-only');
  const deferred=await revise(b=>{b.openQuestions[0].blocking=false;});
  assert.equal(units(await planForAgent(deferred)).get('contact').eligibility,'needs-review');
  assert.equal(result.handoffReady,false);
  assert.equal(result.runtime,'not-checked');
});

test('draft revises one complete authored record and preserves immutable inputs and open decisions',()=>{
  const text=JSON.stringify(demo), index=run(['inspect'],text);
  const propose=(module,record,extra={})=>JSON.stringify({bundle:demo,proposal:{
    module,record,bridgeKey:'hero',expectedDigest:index.digest,snapshotRevision:index.snapshotRevision,revision:'support-3',...extra}});
  const b=demo.contract.bridge;
  const machine=structuredClone(b.interaction.stateMachines[0]);
  machine.transitions[0].to='failed';
  for (const [module,record] of [['interaction',machine],['data',{...b.data.displays[0],purpose:'Revised'}],
    ['motion',{...b.motion.sequences[0],reducedMotion:'Show status text'}]]) {
    const next=run(['draft'],propose(module,record));
    assert.deepEqual(next.snapshot,demo.snapshot);
    assert.deepEqual(next.contract.bridge.openQuestions,b.openQuestions);
    assert.equal(next.contract.bridge.lifecycle.status,'draft');
    const card=run(['inspect','hero'],JSON.stringify(next));
    assert.notEqual(card.digest,index.digest);
    assert.equal(card.contractRevision,'support-3');
    assert.deepEqual(module==='interaction'?card.card.machines[0].machine:card.card[module][0],record);
  }
  for(const arg of [propose('interaction',machine,{bridgeKey:'home'}),propose('interaction',machine,{revision:'support-2'}),
    propose('interaction',machine,{expectedDigest:'0'.repeat(64)}),propose('interaction',machine,{snapshotRevision:'0'.repeat(64)}),
    propose('interaction',b.interaction.stateMachines[0]),propose('interaction',{...machine,initial:'missing'}),
    propose('interaction',{...machine,scope:'contact'},{bridgeKey:'contact'}),propose('lifecycle',{})]){
    const rejected=cli(['draft'],arg);assert.equal(rejected.status,2);assert.equal(rejected.stdout,'');
  }
  assert.equal(JSON.stringify(demo),text);
});

test('SPEC-24 T01/T02/T08 source intent stays separate from two local targets, an explicit draft and a remote reaction',async()=>{
  for (const draft of [true,false]) {
    const bundle=await revise((b,s)=>{
      const source=s.dependencies.find(n=>n.id==='10:1');
      source.name='Button [action=modal:help]';
      source.tags={action:['modal:help']};
      for (const [i,id] of ['10:3','10:6'].entries()) {
        const node=s.nodes.find(n=>n.id===id);
        const value=i?'modal:call':'modal:mail';
        node.name=draft && !i?'Contact [control]':'Contact [action='+value+']';
        node.tags=draft && !i?{control:[true]}:{action:[value]};
        node.native.reactions=[{actions:[{destinationId:'99:1'},{destinationId:'10:5'}]}];
      }
    });
    const {card}=await inspectForAgent(bundle,'contact');
    assert.equal(card.sources.length,1);
    assert.deepEqual(card.sources[0].intent.action,['modal:help']);
    assert.ok(card.instances.every(n=>n.component.overridden));
    assert.deepEqual(card.instances[0].local,draft?{control:[true]}:{action:['modal:mail']});
    assert.deepEqual(card.instances[1].local.action,['modal:call']);
    assert.deepEqual(card.instances[0].targets.map(t=>t.coverage),['unknown-outside-capture','captured']);
    if (draft) assert.ok((await planForAgent(bundle)).destinations.some(d=>d.localOverride && d.status==='candidate'));
  }
});

test('SPEC-24 T03/T06/T07 identically labelled forms cannot share state by name, empty failure still needs an answer',async()=>{
  const bundle=await revise(b=>{
    b.interaction.stateMachines=['hero','contact'].map(scope=>({
      id:scope+'-form',scope,states:['idle','done','unused'],initial:'idle',label:'Contact',
      transitions:[{id:'send',from:'idle',event:'submit',to:'done',guard:'throw new Error()',pending:{},outcomes:{failure:{}},
        focus:{returnTo:'opener'},history:'unchanged',persistence:{reset:'close'},feedback:{announcement:'sent'}}]
    }));
  });
  const {card}=await inspectForAgent(bundle,'contact');
  assert.deepEqual(card.machines.map(row=>row.machine.id),['contact-form']);
  assert.deepEqual(card.machines[0].gaps[0].review,['failure','cancel','concurrency','retry']);
  assert.equal(card.machines[0].machine.transitions[0].focus.returnTo,'opener');
  assert.equal(card.runtime,'not-checked');
});

import canonicalExample from '../validator/examples/bridge-contract.valid.json' with {type:'json'};
import { pendingReviews } from '../validator/behavior.mjs';
test('the canonical list of filter outcomes has both branches and still needs retry and cancellation',()=>{
  const t=canonicalExample.bridge.interaction.stateMachines.flatMap(m=>m.transitions).find(t=>t.id==='apply-filters');
  assert.deepEqual(pendingReviews(t),['cancel','retry']);
  assert.deepEqual(pendingReviews({...t,outcomes:[{when:'success'},{when:'error'}]}),['success','failure','cancel','retry']);
});

test('SPEC-29-T01 T02 T03 T04 T07 T08 exact local answer is inert, scoped, revision-bound and opt-in',async()=>{
  async function example(edit=()=>{}) {
    const draft=await revise((b,s)=>{
      const local=s.nodes.find(n=>n.id==='10:3');
      local.name='Contact [control]';local.tags={control:[true]};
    });
    const plan=await planForAgent(draft);
    const {ref,field,sourceId,affected}=plan.destinations.find(d=>!d.localOverride);
    const {transferId,contractRevision}=draft.contract.bridge.lifecycle;
    const doc={questionId:'contact-action',owner:'synthetic-designer',ref,field,sourceId,affected,
      contractRevision,snapshotRevision:plan.snapshotRevision,transferId,answer:'Open the support dialog. <script>inert</script>'};
    const q=draft.contract.bridge.openQuestions[0];
    edit(doc,q);
    const decision=JSON.stringify(doc)+'\n';
    const digest=createHash('sha256').update(decision).digest('hex');
    Object.assign(q,{status:'answered',decisionLink:'https://example.invalid/decision#sha256='+digest});
    draft.association=(await createContractAssociation(draft.snapshot,draft.contract,{contexts:draft.association.contexts})).association;
    return {bundle:draft,decision};
  }
  const input=await example();
  const result=run(['plan'],JSON.stringify(input));
  assert.equal(result.answers[0].evidence,'matched');
  assert.match(result.answers[0].answer,/inert/);
  assert.deepEqual(result.answers[0].affected,[{contextId:'home-narrow',nodeId:'10:6'}]);
  assert.equal(result.answers[0].ownerAuthentication,'not-checked');
  assert.equal(result.destinations.length,1);
  assert.equal(result.destinations[0].localOverride,true);
  assert.equal(result.work.units.find(u=>u.ref==='contact').eligibility,'needs-review');
  assert.equal(result.runtime,'not-checked');
  assert.equal(result.handoffReady,false);
  const check=(input,decision=input.decision)=>planForAgent(input.bundle,undefined,undefined,decision);
  assert.equal((await planForAgent(input.bundle)).answers[0].evidence,'unavailable');
  assert.equal((await check(input,input.decision.trim())).answers[0].reason,'decision-digest');
  for(const [field,reason] of [['transferId','transfer'],['contractRevision','contract-revision'],['owner','owner'],
    ['ref','question-scope'],['snapshotRevision','snapshot-revision'],['field','source-or-field'],['sourceId','source-or-field']]) {
    const stale=await check(await example(d=>{d[field]='different';}));
    assert.equal(stale.answers[0].reason,reason);
    assert.equal(stale.destinations.length,2);
  }
  const stale=await check(await example(d=>d.affected.push(d.affected[0])));
  assert.equal(stale.answers[0].reason,'affected-nodes');
  await assert.rejects(check(input,'x'.repeat(65537)),/invalid-decision/);
  await assert.rejects(check(input,'{"__proto__":{}}'),/invalid-decision/);
});

test('SPEC-29-T06 answers on the same scope retain both addresses, a different owner is never queried by label',async()=>{
  const edited=await revise(b=>{
    const q=b.openQuestions[0];
    Object.assign(q,{status:'answered',decisionLink:'https://example.invalid/first'});
    b.openQuestions.push({...q,id:'second',decisionLink:'https://example.invalid/other'},
      {...q,id:'other-control',scope:['home']});
  });
  const result=await planForAgent(edited);
  assert.deepEqual(result.conflicts,[{ref:'contact',reason:'competing-decisions',questionIds:['contact-action','second']}]);
  assert.deepEqual(result.answers.filter(a=>a.refs.includes('contact')).map(a=>a.decisionLink),
    ['https://example.invalid/first','https://example.invalid/other']);
  assert.ok(result.answers.every(a=>a.evidence==='unavailable'));
  assert.equal(result.destinations[0].status,'reconcile');
  assert.equal(result.work.units.find(u=>u.ref==='contact').eligibility,'needs-review');
  assert.equal(result.runtime,'not-checked');
});

test('SPEC-28 shared prerequisites, requirement strings and stale authorization checks',async()=>{
  const edited=await revise(b=>{
    b.lifecycle.requirements=['required'];
    const m=b.interaction.stateMachines[0];
    m.transitions[0].event={type:'click',source:'contact'};
    m.transitions[1].event={type:'retry',source:'required'};
    b.openQuestions.push({...b.openQuestions[0],id:'second',scope:['required']});
  });
  const plan=await planForAgent(edited);
  const machine=plan.work.units.find(u=>u.ref==='support-availability');
  assert.deepEqual(machine.reasons.map(r=>r.via),['contact','required']);
  assert.equal(machine.eligibility,'blocked');
  assert.equal(plan.work.units.find(u=>u.ref==='home').eligibility,'scoped-work');
  assert.deepEqual(await planForAgent(edited,undefined,plan),plan);
  await assert.rejects(planForAgent(demo,undefined,plan),/stale-plan/);
  await assert.rejects(planForAgent(edited,undefined,{digest:plan.digest}),/stale-plan/);
});

test('SPEC-28 T01 T02 T03 T06 T07 localizes external and requirement blockers, preserves independent work',async()=>{
  const edited=await revise(b=>{
    b.context.externalDependencies=[{id:'support-kit',kind:'component',reference:'10:1',
      status:'unverified',owner:'designer',reviewAt:'release'}];
    const q=b.openQuestions[0];
    q.scope=['support-kit'];
    b.lifecycle.deviations.push({id:'extra',requirement:'REQ-CONTACT',scope:['hero'],reason:'review',
      impact:'unknown',mitigation:'review',owner:'designer',status:'proposed'});
    b.openQuestions.push({...q,id:'second',scope:['REQ-CONTACT']});
  });
  const result=await planForAgent(edited);
  const unit=(plan,ref)=>plan.work.units.find(u=>u.ref===ref);
  for (const [ref,via] of [['contact','support-kit'],['hero','REQ-CONTACT']]) {
    assert.equal(unit(result,ref).eligibility,'blocked');
    assert.ok(unit(result,ref).reasons.some(r=>r.via===via));
  }
  assert.equal(unit(result,'home').eligibility,'scoped-work');
  assert.equal(result.status,'partial');
  assert.equal(result.lifecycle,'draft');
  const stale=await revise(b=>Object.assign(b.openQuestions[0],{status:'answered',decisionLink:'https://example.invalid/stale'}));
  const next=await planForAgent(stale);
  assert.equal(unit(next,'contact').eligibility,'needs-review');
  assert.deepEqual(unit(next,'home'),unit(result,'home'));
  const partial=await revise((b,s)=>{s.scope.completeness='partial';});
  assert.equal(unit(await planForAgent(partial),'home').eligibility,'needs-review');
});

test('SPEC-28 T04 T05 T08 fallback has a gate, large cyclic scopes terminate with deterministic causes',async()=>{
  await assert.rejects(revise(b=>Object.assign(b.openQuestions[0],{blocking:false,fallback:' '})),/fallback/);
  const graph=await revise(b=>{
    b.lifecycle.requirements=Array.from({length:400},(_,i)=>'r-'+i);
    b.lifecycle.deviations=b.lifecycle.requirements.map((requirement,i)=>({id:'d-'+i,requirement,
      scope:['r-'+((i+1)%400)],reason:'review',impact:'unknown',mitigation:'review',owner:'owner',status:'proposed'}));
    b.openQuestions[0].scope=['r-0'];
  });
  const result=await planForAgent(graph);
  assert.equal(result.work.units.filter(u=>u.eligibility==='blocked').length,400);
  assert.deepEqual(await planForAgent(graph,undefined,result),result);
  await assert.rejects(planForAgent(demo,undefined,result),/stale-plan/);
});
