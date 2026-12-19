import { createContractAssociation,readHandoffBundle } from '../validator/contract-association.mjs';
import { canonicalHandoffJSON } from '../validator/handoff.mjs';

// Propose one complete authored record within an existing draft. Target paths
// come from the canonical module shapes, never from a model-supplied pointer.
const modules=new Map([
  ['interaction',['stateMachines','id',r=>r.scope]],
  ['data',['displays','displayId',r=>r.displayId]],
  ['motion',['sequences','sequenceId',r=>r.driver?.source]]
]);

export async function draftBehavior(input,proposal) {
  if (!proposal || Object.keys(proposal).sort().join(',')!=='bridgeKey,expectedDigest,module,record,revision,snapshotRevision')
    throw new Error('expected-scoped-proposal');
  const {bridgeKey,expectedDigest,module,record,revision,snapshotRevision}=proposal;
  const {bundle:{snapshot,contract,association},report}=await readHandoffBundle(input);
  const b=contract.bridge,life=b.lifecycle;
  if (report.status!=='linked'||life.status!=='draft') throw new Error('linked-draft-required');
  if (expectedDigest!==report.contractSha256 || snapshotRevision!==snapshot.revision) throw new Error('stale-input');
  if (typeof revision!=='string'||!revision.trim()||revision.trim()!==revision||revision===life.contractRevision)
    throw new Error('new-revision-required');
  if (!modules.has(module) || !record || typeof record!=='object' || Array.isArray(record)) throw new Error('invalid-record');
  const [field,id,owner]=modules.get(module);
  if (!b.identity.elements.some(e=>e.bridgeKey===bridgeKey) || owner(record)!==bridgeKey || typeof record[id]!=='string')
    throw new Error('invalid-owner');
  const rows=(b[module]??={})[field]??=[];
  const index=rows.findIndex(r=>r[id]===record[id]);
  const before=rows[index]??null;
  if (before && owner(before)!==bridgeKey) throw new Error('owner-change');
  if (before && Object.keys(before).some(key=>!Object.hasOwn(record,key))) throw new Error('missing-record-fields');
  rows[index<0?rows.length:index]=record;
  life.contractRevision=revision;
  const linked=await createContractAssociation(snapshot,contract,{contexts:association.contexts});
  if (before && canonicalHandoffJSON(before)===canonicalHandoffJSON(record)) throw new Error('unchanged-record');
  const result=await readHandoffBundle({snapshot,contract,association:linked.association});
  if (result.report.status!=='linked') throw new Error('review-new-association');
  return result.bundle;
}
