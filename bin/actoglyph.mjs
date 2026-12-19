#!/usr/bin/env node
import { createContractAssociation, MAX_CONTRACT_ASSOCIATION_BYTES as limit, readHandoffBundle } from '../validator/contract-association.mjs';
import { usage } from './usage.mjs';
import { draftBehavior } from './draft.mjs';
import { planForAgent } from '../validator/agent-plan.mjs';
import { inspectForAgent } from '../validator/behavior.mjs';
import { supportPolicy } from '../src/support-policy.js';
import snapshot from '../validator/examples/handoff.valid.json' with {type:'json'};
import sample from '../validator/examples/bridge-associated-contract.valid.json' with {type:'json'};
import link from '../validator/examples/contract-association.valid.json' with {type:'json'};

async function stdin() {
  let total = 0;
  const chunks = [];
  for await (const chunk of process.stdin) {
    total += chunk.byteLength;
    if (total > limit) throw new Error('input-limit');
    chunks.push(chunk);
  }
  return new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
}

async function bind(input) {
  if (!input || Object.keys(input).sort().join(',') !== 'contexts,contract,snapshot') throw new Error('expected-snapshot-contract-contexts');
  const {snapshot,contract,contexts} = input;
  const {association} = await createContractAssociation(snapshot,contract,{contexts});
  return readHandoffBundle({snapshot,contract,association});
}

try {
  const [command, key, ...extra] = process.argv.slice(2);
  if (extra.length || key === '' || (['bind','draft','--help'].includes(command) && key !== undefined)) throw new Error('invalid-arguments');
  let result, status;
  if (command === '--help') {
    result=usage;
  } else if (command === 'draft') {
    const input=JSON.parse(await stdin());
    if (!input || Object.keys(input).sort().join(',')!=='bundle,proposal') throw new Error('expected-bundle-proposal');
    result=await draftBehavior(input.bundle,input.proposal);
    status='linked';
  } else if (command === 'plan') {
    const text = await stdin();
    if (key===undefined) {
      const arg=JSON.parse(text.replace(/^\uFEFF/u,''));
      if (arg && Object.keys(arg).sort().join(',')==='bundle,decision') {
        result=await planForAgent(arg.bundle,undefined,undefined,arg.decision);
      } else result=await planForAgent(text);
    }
    else {
      const arg = JSON.parse(text);
      if (!arg || Object.keys(arg).sort().join(',')!=='bundle,reference') throw new Error('expected-bundle-reference');
      result = await planForAgent(arg.bundle,{key,reference:arg.reference});
    }
    status = result.status;
  } else if (command === 'inspect') {
    result = await inspectForAgent(await stdin(),key);
    status = result.status;
  } else if (command === 'bind' || command === 'demo') {
    let source;
    if (command === 'demo') {
      const {revision,...policy} = supportPolicy(key);
      const contract = structuredClone(sample);
      Object.assign(contract.bridge,policy);
      contract.bridge.lifecycle.contractRevision = revision;
      source = {snapshot,contract,contexts:link.contexts};
    } else source = JSON.parse(await stdin());
    const {bundle,report} = await bind(source);
    result = bundle;
    status = report.status;
  } else throw new Error('Unknown command. Run the same script with --help for inputs and examples.');
  const bytes = JSON.stringify(result)+'\n';
  if (Buffer.byteLength(bytes) > limit) throw new Error('output-limit');
  process.stdout.write(bytes);
  if (command !== '--help' && status !== 'linked') process.exitCode = 1;
} catch (error) {
  process.stderr.write(JSON.stringify({status:error.status || 'invalid',code:error.code || 'invalid-input',
    path:error.path || '/',message:error instanceof SyntaxError ? 'invalid-json' : error.message.slice(0,320),handoffReady:false})+'\n');
  process.exitCode = 2;
}
