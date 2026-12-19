import { inspectContractReference, readHandoffBundle, MAX_CONTRACT_ASSOCIATION_BYTES } from './contract-association.mjs';

// Both canonical encodings occur in real contracts. A condition alone
// labels a branch but does not describe what to do when it occurs.
export function pendingReviews(t) {
  if (!t.pending) return [];
  const branches = new Map();
  const outcomes = t.outcomes;
  for (const [key,body] of Object.entries(outcomes || {})) {
    const name = Array.isArray(outcomes) ? body?.when : key;
    if (typeof name !== 'string' || !body || typeof body !== 'object' ||
        !Object.keys(body).some(field=>field!=='when')) continue;
    const kind = name==='error' ? 'failure' : name;
    if (!branches.has(kind)) branches.set(kind,[]);
    branches.get(kind).push(body);
  }
  const missing = [];
  if (!t.to && !branches.has('success')) missing.push('success');
  if (!branches.has('failure')) missing.push('failure');
  if (!t.pending.cancel && !branches.has('cancel') && !t.concurrency?.cancel) missing.push('cancel');
  if (!Object.keys(t.concurrency || {}).length && !t.pending.duplicateEvent) missing.push('concurrency');
  if (!branches.get('failure')?.every(row=>row.retry)) missing.push('retry');
  return missing;
}

// A saved reaction, a tag, a component pin and an authored machine describe
// different kinds of evidence. Never evaluate guards or infer from labels.
export function describeBehavior(bridge) {
  return (bridge.interaction?.stateMachines || []).map(machine => {
    const edges = new Map(machine.states.map(id => [id, []]));
    if (edges.size !== machine.states.length) throw new Error('duplicate-state');
    let opaque = false;
    const gaps = [];
    for (const t of machine.transitions) {
      const missing = pendingReviews(t);
      const outcomes = t.outcomes;
      if (!t.to || outcomes) opaque = true;
      if (t.to) for (const id of [].concat(t.from)) edges.get(id).push(t.to);
      for (const branch of [t.pending, ...Object.values(outcomes || {})]) {
        if (typeof branch?.to === 'string' && !edges.has(branch.to)) missing.push('target:' + branch.to);
      }
      if (missing.length) gaps.push({ transition:t.id, review:missing });
    }
    const seen = new Set([machine.initial]);
    for (const state of seen) for (const next of edges.get(state)) seen.add(next);
    return {machine, opaque, gaps, unreachable:opaque ? [] : machine.states.filter(id=>!seen.has(id))};
  });
}

const intent = tags => Object.fromEntries(['link','control','action','href'].filter(key=>Object.hasOwn(tags,key)).map(key=>[key,tags[key]]));
export function behaviorCard(bundle, key, reference) {
  const { snapshot, contract } = bundle, b = contract.bridge;
  const index = b.identity.elements.findIndex(row=>row.bridgeKey===key);
  if (index < 0) throw new Error('unknown-bridge-key');
  const element = b.identity.elements[index];
  const nodes = new Map([...snapshot.nodes,...snapshot.dependencies].map(node=>[node.id,node]));
  const sources = new Map();
  const instances = (element.designInstance?.sourceNodes || []).map(({contextId,nodeId})=>{
    const node = nodes.get(nodeId);
    if (!node) return {contextId,nodeId,status:'unavailable'};
    const local = intent(node.tags);
    const component = node.type==='INSTANCE' && nodes.get(node.mainComponentId);
    const parent = nodes.get(component?.parentId);
    const candidates = [component, parent?.type==='COMPONENT_SET' && parent].filter(Boolean);
    const source = candidates.find(row=>Object.keys(intent(row.tags)).length);
    if (source && !sources.has(source.id)) sources.set(source.id,{id:source.id,intent:intent(source.tags)});
    const suppressed = !!(Object.keys(local).length || node.tags.decor || node.tags.asset);
    const targets = new Set();
    for (const reaction of node.native.reactions || []) {
      const actions = Array.isArray(reaction?.actions) ? reaction.actions : [reaction?.action];
      for (const action of actions) {
        if (typeof action?.destinationId==='string' && action.destinationId) targets.add(action.destinationId);
      }
    }
    return {contextId,nodeId,local,
      reactions:node.native.reactions ?? 'not-exported',
      ...(targets.size ? {targets:[...targets].map(id=>({id,coverage:nodes.has(id)?'captured':'unknown-outside-capture'}))} : {}),
      component:source ? {id:source.id, overridden:suppressed} : node.type==='INSTANCE' && !component ? 'unavailable' : null};
  });
  const pin = element.template?.contractRef;
  const inherited = pin ? inspectContractReference(contract, '/bridge/identity/elements/'+index+'/template/contractRef', reference) : null;
  const q = (b.openQuestions || []).filter(item=>item.scopeRef===key || item.scope?.includes(key));
  const machines = describeBehavior(b).filter(row=>row.machine.scope===key);
  return {key, role:element.role, instances, sources:[...sources.values()], inherited, machines,
    accessibility:(b.accessibility?.elements || []).filter(item=>item.element===key),
    data:(b.data?.displays || []).filter(item=>item.displayId===key),
    motion:(b.motion?.sequences || []).filter(item=>item.driver?.source===key),
    questions:q, runtime:'not-checked', handoffReady:false};
}

export async function inspectForAgent(input, key, reference) {
  const {bundle, report} = await readHandoffBundle(input);
  if (reference !== undefined && key === undefined) throw new Error('reference-needs-identity');
  const b = bundle.contract.bridge;
  const result = {
    status:report.status, scope:report.scope, snapshotRevision:report.snapshotRevision,
    contractRevision:report.contractRevision, digest:report.contractSha256,
    lifecycle:b.lifecycle.status, warnings:report.warnings, coverage:report.coverage,
    handoffReady:false, readinessClaim:'none',
    ...(key === undefined ? {
      identities:b.identity.elements.map(row=>row.bridgeKey),
      states:(b.interaction?.stateMachines || []).map(row=>({id:row.id,scope:row.scope ?? null})),
      questions:report.questionRefs,
      data:(b.data?.displays || []).map(d=>d.displayId),
      motion:(b.motion?.sequences || []).map(m=>({id:m.sequenceId,source:m.driver?.source})),
    } : {card:behaviorCard(bundle,key,reference)})
  };
  if (new TextEncoder().encode(JSON.stringify(result)+'\n').length > MAX_CONTRACT_ASSOCIATION_BYTES) throw new Error('output-limit');
  return result;
}
