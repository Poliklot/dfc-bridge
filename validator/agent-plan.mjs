import { canonicalHandoffJSON } from './handoff.mjs';
import { sha256 } from './handoff-sha256.mjs';
import { describeBehavior, behaviorCard } from './behavior.mjs';
import { readHandoffBundle, MAX_CONTRACT_ASSOCIATION_BYTES } from './contract-association.mjs';

// Projections for an agent, never extra fields in the authored contract.
function indexBundle({snapshot,contract}) {
  const b = contract.bridge;
  const nodes = new Map([...snapshot.nodes,...snapshot.dependencies].map(n=>[n.id,n]));
  const elements = new Map(b.identity.elements.map(e=>[e.bridgeKey,e]));
  const questions = (b.openQuestions || []).map((q,i)=>({
    ...q, refs:[...new Set([...(q.scope || []),q.scopeRef].filter(Boolean))].sort(),
    path:'/bridge/openQuestions/'+i
  }));
  const byRef = new Map();
  for (const q of questions) for (const ref of q.refs) {
    if (!byRef.has(ref)) byRef.set(ref,[]);
    byRef.get(ref).push(q);
  }
  return {b,nodes,elements,questions,byRef,unavailable:new Set(snapshot.coverage.unavailable.map(item=>item.nodeId))};
}

const explicit = tags=>['control','link','action','href'].some(k=>Object.hasOwn(tags,k));
function destinations({nodes,elements,byRef}) {
  const resolved = [], conflicts = [];
  const groups = new Map();
  const overlap = new Map();
  for (const [ref,qs] of byRef) if (qs.length>1) {
    overlap.set(ref,qs.map(q=>q.id));
    const decided=qs.filter(q=>['answered','closed'].includes(q.status));
    if (new Set(decided.map(q=>q.decisionLink)).size>1) {
      // Refer to the authored records once. A shared scope alone cannot prove
      // that the answers mean the same thing or that the newer one wins.
      conflicts.push({ref,reason:'competing-decisions',questionIds:decided.map(q=>q.id)});
    }
  }
  for (const [ref,element] of elements) {
    const kind = element.role.kind;
    if (!['link','control'].includes(kind)) continue;
    const obligations = byRef.get(ref) || [];
    const values = new Map();
    for (const {contextId,nodeId} of element.designInstance.sourceNodes) {
      const node = nodes.get(nodeId);
      if (!node || node.tags.asset || node.tags.decor) continue;
      const main = node.type==='INSTANCE' && nodes.get(node.mainComponentId);
      const parent = nodes.get(main?.parentId);
      const component = [main,parent?.type==='COMPONENT_SET' && parent].find(n=>n && explicit(n.tags));
      const local = explicit(node.tags);
      const source = local ? node : component;
      // An explicit local draft on an instance has its own obligation.
      const isolated = node.type==='INSTANCE' && local;
      const field = kind==='link' ? 'href' : 'action';
      const targets = source?.tags[field] || [];
      if (targets.length && targets.every(v=>typeof v==='string' && v.trim())) {
        for (const value of targets) {
          const key = JSON.stringify([source.id,field,value]);
          if (!values.has(key)) values.set(key,{ref,field,sourceId:source.id,value,localOverride:isolated,affected:[]});
          values.get(key).affected.push({contextId,nodeId});
        }
        continue;
      }
      // Missing component evidence is not a shared owner. Keep independent
      // observations even when both layers carry the same display name.
      const sourceId = source?.id || null;
      const key = JSON.stringify([ref,field,sourceId ?? nodeId,isolated]);
      let item = groups.get(key);
      if (!item) {
        const ids = isolated || !sourceId || obligations.length!==1 ? [] : [obligations[0].id];
        item = {ref,field,sourceId,localOverride:isolated,questionIds:ids,
          status:!isolated && overlap.has(ref) ? 'reconcile' : ids.length===1 ? 'review-existing' : 'candidate',
          affected:[]};
        groups.set(key,item);
      }
      item.affected.push({contextId,nodeId});
    }
    const entries = [...values.values()];
    const start = resolved.length;
    resolved.push(...entries);
    if (new Set(entries.map(e=>e.value)).size>1) conflicts.push({ref,reason:'different-targets',records:entries.map((_,i)=>start+i)});
  }
  return {resolved,conflicts,destinations:[...groups.values()],overlaps:[...overlap].map(([ref,ids])=>({ref,ids}))};
}

// Supplying a contract is an explicit choice. URLs remain inert even when
// the question's author has marked it answered.
function decisions(index,bundle,supplied) {
  const machines = describeBehavior(index.b).map(({machine,gaps},i)=>({
    id:machine.id,scope:machine.scope ?? null,path:'/bridge/interaction/stateMachines/'+i,gaps
  }));
  const answers = index.questions.filter(q=>['answered','closed'].includes(q.status)).map(q=>({
    id:q.id,path:q.path,refs:q.refs,decisionLink:q.decisionLink ?? null,evidence:'unavailable'
  }));
  const inherited = [];
  if (supplied !== undefined && !index.elements.get(supplied.key)?.template?.contractRef) throw new Error('unknown-pin');
  for (const [ref,element] of index.elements) {
    const pin = element.template?.contractRef;
    if (!pin) continue;
    if (supplied?.key!==ref) {inherited.push({ref,pin,status:'missing'});continue;}
    const card = behaviorCard(bundle,ref,supplied.reference);
    const result = card.inherited;
    inherited.push({ref,pin,status:result.status,errors:result.errors,
      ...(result.status==='pinned' ? {value:result.value} : {}),
      excluded:card.instances.filter(item=>item.component?.overridden || Object.keys(item.local||{}).length).map(item=>item.nodeId)});
  }
  return {machines,answers,inherited};
}

// Only an explicitly supplied document may satisfy a destination question.
// A digest binds the exact UTF-8 bytes, not the identity of the signer. Never
// open decisionLink or promote an answer into a tag, an action or a QA result.
function matchDecision(text,index,plan) {
  if (typeof text!=='string' || text.length>65536) throw new Error('invalid-decision');
  const bytes=new TextEncoder().encode(text);
  if (!bytes.length || bytes.length>65536) throw new Error('invalid-decision');
  const digest=Array.from(sha256(bytes),v=>v.toString(16).padStart(2,'0')).join('');
  const doc=JSON.parse(text);
  if (!doc || Object.keys(doc).sort().join(',')!=='affected,answer,contractRevision,field,owner,questionId,ref,snapshotRevision,sourceId,transferId' ||
      !['questionId','ref','field','answer','transferId','contractRevision','snapshotRevision','sourceId','owner']
        .every(k=>typeof doc[k]==='string' && doc[k].trim()===doc[k] && doc[k]) ||
      !Array.isArray(doc.affected) || !doc.affected.length || doc.affected.some(item=>!item ||
        Object.keys(item).sort().join(',')!=='contextId,nodeId' ||
        typeof item.contextId!=='string' || typeof item.nodeId!=='string')) throw new Error('invalid-decision');
  const decision=plan.answers.find(a=>a.id===doc.questionId);
  if (!decision) throw new Error('unknown-decision');
  const question=index.questions.find(q=>q.id===doc.questionId);
  const stale=reason=>Object.assign(decision,{evidence:'stale',reason});
  if (decision.decisionLink!=='urn:sha256:'+digest &&
      !(/^https:\/\/[^\s#\\]+#sha256=[a-f0-9]{64}$/iu.test(decision.decisionLink) &&
        decision.decisionLink.endsWith('#sha256='+digest))) return stale('decision-digest');
  if (plan.status!=='linked'||plan.scope.completeness!=='full') return stale('scope-not-verified');
  if (doc.transferId!==index.b.lifecycle.transferId) return stale('transfer');
  if (doc.snapshotRevision!==plan.snapshotRevision) return stale('snapshot-revision');
  if (doc.contractRevision!==plan.contractRevision) return stale('contract-revision');
  const owner=typeof question.owner==='string'?question.owner:question.owner.id;
  if (doc.owner!==owner) return stale('owner');
  if (question.refs.length!==1 || question.refs[0]!==doc.ref) return stale('question-scope');
  if (plan.conflicts.some(c=>c.ref===doc.ref)||plan.overlaps.some(c=>c.ref===doc.ref)) return stale('competing-decisions');
  const matches=plan.destinations.filter(d=>d.ref===doc.ref && d.field===doc.field && !d.localOverride &&
    d.sourceId===doc.sourceId && d.questionIds.includes(doc.questionId));
  if (matches.length!==1) return stale('source-or-field');
  const [group]=matches;
  const keys=items=>items.map(({contextId,nodeId})=>JSON.stringify([contextId,nodeId])).sort();
  if (canonicalHandoffJSON(keys(group.affected))!==canonicalHandoffJSON(keys(doc.affected))) return stale('affected-nodes');
  Object.assign(decision,{evidence:'matched',owner,answer:doc.answer,field:group.field,sourceId:group.sourceId,
    affected:group.affected,ownerAuthentication:'not-checked'});
  plan.destinations=plan.destinations.filter(d=>d!==group);
}

// Build only directed, authored dependencies. Tree containment and matching
// labels are not consumption. Bound edges and retain every incoming cause.
function workGraph({b,nodes,elements,questions,unavailable},report,plan) {
  const edges=[],consumers=new Map(), units=new Map(),queue=[];
  const add = (ref,kind)=>{
    if (units.has(ref)) units.get(ref).ambiguous=true;
    else units.set(ref,{ref,kind,eligibility:'scoped-work',reasons:[]});
  };
  const edge = (from,to,kind)=>{
    if (!consumers.has(from)) consumers.set(from,new Set());
    if (consumers.get(from).has(to)) return;
    if (edges.length>=30000) throw new Error('graph-limit');
    consumers.get(from).add(to);
    edges.push({from,to,kind});
  };
  const flag = (ref,reason,blocking=false)=>{
    const unit=units.get(ref);
    if (!unit) throw new Error('unknown-unit');
    unit.reasons.push(reason);
    if (unit.eligibility==='blocked'||(!blocking && unit.eligibility==='needs-review')) return;
    unit.eligibility=blocking?'blocked':'needs-review';
    queue.push(unit);
  };
  for (const id of elements.keys()) add(id,'identity');
  for (const c of b.structure.contexts) add(c.id,'context');
  for (const r of b.lifecycle.requirements) add(typeof r==='string'?r:r.id,'requirement');
  const externalByNode=new Map();
  for (const d of b.context.externalDependencies || []) {
    add(d.id,'external');
    if (nodes.has(d.reference)) {
      if (!externalByNode.has(d.reference)) externalByNode.set(d.reference,[]);
      externalByNode.get(d.reference).push(d.id);
    }
    flag(d.id,{kind:'external',status:d.status});
  }
  for (const m of b.interaction?.stateMachines || []) {
    add(m.id,'machine');
    if (m.scope) edge(m.id,m.scope,'machine-scope');
    else flag(m.id,{kind:'unscoped-machine'});
    for (const t of m.transitions) if (typeof t.event==='object') edge(t.event.source,m.id,'event-source');
  }
  for (const entry of [...b.lifecycle.deviations,...(b.exceptions||[])]) {
    if (entry.status==='rejected' || entry.status==='resolved') continue;
    for (const ref of entry.scope) {
      edge(entry.requirement,ref,'requirement-scope');
      flag(ref,{kind:'deviation',id:entry.id,status:entry.status});
    }
  }
  const sourceOwners=new Map();
  for (const [ref,e] of elements) for (const {nodeId} of e.designInstance.sourceNodes) {
    if (!sourceOwners.has(nodeId)) sourceOwners.set(nodeId,new Set());
    sourceOwners.get(nodeId).add(ref);
  }
  for (const [ref,e] of elements) {
    const sources=new Set();
    if (e.template?.sourceComponentId) sources.add(e.template.sourceComponentId);
    for (const {contextId,nodeId} of e.designInstance.sourceNodes) {
      sources.add(nodeId);
      edge(contextId,ref,'source-context');
      const n = nodes.get(nodeId);
      if (n?.type==='INSTANCE') sources.add(n.mainComponentId);
    }
    for (const nodeId of sources) {
      for (const owner of sourceOwners.get(nodeId)||[]) if (owner!==ref) edge(owner,ref,'main-component');
      for (const external of externalByNode.get(nodeId)||[]) edge(external,ref,'external-source');
      if (!nodes.has(nodeId) || unavailable.has(nodeId)) flag(ref,{kind:'unavailable-node',nodeId});
    }
  }
  for (const unit of units.values()) {
    if (unit.ambiguous) flag(unit.ref,{kind:'ambiguous-namespace'});
    if (plan.scope.completeness!=='full' || report.status==='unverified' || report.unsupported.length) flag(unit.ref,{kind:'source-review'});
  }
  const matched=new Set(plan.answers.filter(a=>a.evidence==='matched').map(a=>a.id));
  for (const q of questions) {
    const open=!['answered','closed'].includes(q.status);
    const fallback=open && !q.blocking;
    const validFallback=!!(q.fallback?.trim() && (q.due || q.reviewAt?.trim()));
    for (const ref of q.refs) flag(ref,{kind:open?'question':matched.has(q.id)?'review-decision':'unavailable-decision',id:q.id,
      ...(fallback ? {fallback:validFallback?'owner-review-required':'missing'} : {})},open && (q.blocking || !validFallback));
  }
  for (const {ref,status} of plan.inherited) if (status!=='pinned') flag(ref,{kind:'template',status});
  for (const {id,gaps} of plan.machines) if (gaps.length) flag(id,{kind:'incomplete-transitions'});
  for (const {ref,status} of plan.destinations) flag(ref,{kind:'destination',status});
  for (const {ref,reason} of plan.conflicts) flag(ref,{kind:reason});
  // Propagate the strongest restriction. Keep every distinct incoming cause,
  // even when a different prerequisite already blocked the same unit.
  for (const unit of queue) for (const ref of consumers.get(unit.ref) || []) {
    const target=units.get(ref);
    if (target.eligibility==='blocked' || target.eligibility===unit.eligibility) continue;
    target.eligibility=unit.eligibility;
    queue.push(target);
  }
  for (const {from,to} of edges) if (from!==to && units.get(from).eligibility!=='scoped-work') {
    units.get(to).reasons.push({kind:'dependency',via:from});
  }
  return {edges,units:[...units.values()],coverage:'declared-edges-only'};
}

export async function planForAgent(input,supplied,expected,decisionText) {
  const {bundle, report} = await readHandoffBundle(input);
  if (expected!==undefined && (expected?.digest!==report.contractSha256 ||
      expected?.snapshotRevision!==bundle.snapshot.revision)) throw new Error('stale-plan');
  const index = indexBundle(bundle);
  const result = {
    status:report.status, scope:{...report.scope,completeness:bundle.snapshot.scope.completeness}, snapshotRevision:report.snapshotRevision,
    contractRevision:report.contractRevision,digest:report.contractSha256,
    lifecycle:index.b.lifecycle.status, warnings:report.warnings,
    questions:index.questions,...destinations(index),...decisions(index,bundle,supplied),
    runtime:'not-checked', handoffReady:false
  };
  if (decisionText!==undefined) matchDecision(decisionText,index,result);
  result.work = workGraph(index,report,result);
  if (new TextEncoder().encode(JSON.stringify(result)+'\n').length > MAX_CONTRACT_ASSOCIATION_BYTES) throw new Error('output-limit');
  return result;
}
