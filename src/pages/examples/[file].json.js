import snapshot from '../../../validator/examples/handoff.valid.json';
import base from '../../../validator/examples/bridge-associated-contract.valid.json';
import { contexts } from '../../../validator/examples/contract-association.valid.json';
import { createContractAssociation, readHandoffBundle } from '../../../validator/contract-association.mjs';
import { supportPolicy } from '../../support-policy.js';

export async function getStaticPaths() {
  const entry = (file, value) => ({ params: { file }, props: { body: JSON.stringify(value, null, 2) + '\n' } });
  const paths = [entry('handoff', snapshot)];
  for (const mode of ['manual', 'auto']) {
    const contract = structuredClone(base);
    const { revision, ...policy } = supportPolicy(mode);
    contract.bridge.lifecycle.contractRevision = revision;
    Object.assign(contract.bridge, policy);
    const bound = await createContractAssociation(JSON.stringify(snapshot), JSON.stringify(contract), { contexts });
    if (bound.report.status !== 'linked') throw new Error('Unlinked support example');
    const { bundle } = await readHandoffBundle({ snapshot, contract, association: bound.association });
    paths.push(entry(mode + '-actoglyph', bundle));
    paths.push(entry(mode + '-contract', contract), entry(mode + '-association', bound.association));
  }
  return paths;
}

export function GET({ props }) {
  return new Response(props.body, { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
