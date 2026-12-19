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
  return {b,nodes,elements,questions,byRef};
}

const explicit = tags=>['control','link','action','href'].some(k=>Object.hasOwn(tags,k));
function destinations({b,nodes,elements,byRef}) {
  const groups = new Map();
  const overlap = new Map();
  for (const [ref,qs] of byRef) if (qs.length>1) overlap.set(ref,qs.map(q=>q.id));
  const machines = new Set((b.interaction?.stateMachines || []).map(m=>m.scope));
  for (const [ref,element] of elements) {
    const kind = element.role.kind;
    if (!['link','control'].includes(kind)) continue;
    const obligations = byRef.get(ref) || [];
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
      if (source?.tags[field]?.some(v=>typeof v==='string' && v.trim())) continue;
      if (!isolated && !obligations.length && machines.has(ref)) continue;
      const sourceId = isolated ? nodeId : component?.id || null;
      const key = JSON.stringify([ref,field,sourceId,isolated]);
      let item = groups.get(key);
      if (!item) {
        const ids = isolated || obligations.length!==1 ? [] : [obligations[0].id];
        item = {ref,field,sourceId,localOverride:isolated,questionIds:ids,
          status:!isolated && overlap.has(ref) ? 'reconcile' : ids.length===1 ? 'review-existing' : 'candidate',
          affected:[]};
        groups.set(key,item);
      }
      item.affected.push({contextId,nodeId});
    }
  }
  return {destinations:[...groups.values()],overlaps:[...overlap].map(([ref,ids])=>({ref,ids}))};
}

export async function planForAgent(input) {
  const {bundle, report} = await readHandoffBundle(input);
  const index = indexBundle(bundle);
  const result = {
    status:report.status, scope:report.scope, snapshotRevision:report.snapshotRevision,
    contractRevision:report.contractRevision,digest:report.contractSha256,
    lifecycle:index.b.lifecycle.status, warnings:report.warnings,
    questions:index.questions,...destinations(index),
    runtime:'not-checked', handoffReady:false
  };
  if (new TextEncoder().encode(JSON.stringify(result)+'\n').length > MAX_CONTRACT_ASSOCIATION_BYTES) throw new Error('output-limit');
  return result;
}
