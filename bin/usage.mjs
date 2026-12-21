// Published by both the downloadable CLI and agent.json.
export const usage = {
  example: [['demo','auto'], ['inspect','hero']],
  purpose: 'Pass a Figma design contract between AI agents. Bind a snapshot, inspect exact identities and plan implementation around unresolved decisions.',
  runtime: 'node >=22.23.4',
  commands: ['demo auto', 'demo manual', 'inspect', 'inspect <bridgeKey>', 'plan', 'plan <bridgeKey>', 'bind', 'draft', '--help'],
  inputs: {
    demo: 'Synthetic example. No input.',
    inspect: 'Actoglyph bundle. Omit the key first, then select an exact key from identities.',
    plan: 'Bundle or {bundle, decision}. A keyed plan requires {bundle, reference}.',
    bind: '{snapshot, contract, contexts}',
    draft: '{bundle, proposal}'
  },
  input: 'stdin JSON', output: 'stdout JSON', maxBytes: 2097152, network: false, writes: false,
  exits: {0:'linked or informational',1:'partial-or-unverified',2:'rejected'},
  runtimeApproval: false
};
