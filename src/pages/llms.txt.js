export function GET({site}) {
  const root = new URL(import.meta.env.BASE_URL.replace(/\/?$/, '/'),site);
  const links = [
    ['Agent skill and CLI workflow','SKILL.md'],
    ['Standalone offline CLI for Node.js','actoglyph.mjs'],
    ['Read-only MCP server for one authorized local bundle','actoglyph-mcp.mjs'],
    ['File checksums and entry points','agent.json'],
    ['Figma to code handoff','en/#agents'],
    ['Передача макета Figma ИИ-разработчику','ru/#agents'],
    ['将 Figma 设计交给编程智能体','zh/#agents'],
    ['Transfer contract and source precedence','en/reference/transfer-contract/#contract-association'],
    ['Authoring schema','schema/bridge.schema.json'],
    ['Snapshot schema','schema/handoff.schema.json'],
    ['Association schema','schema/contract-association.schema.json'],
    ['Layer tags','data/tags.json'],
    ['Automatic retry example','examples/auto-actoglyph.json'],
    ['Manual retry example','examples/manual-actoglyph.json']
  ];
  return new Response(['# Actoglyph', '',
    '> Actoglyph (formerly DFC Bridge) carries Figma actions, state transitions, data, motion and open questions between design and coding agents.',
    '', '## Start here', '', ...links.map(([label, path]) => '- ['+label+']('+new URL(path,root).href+')'),
    '', '## Offline example', '', 'Run `node actoglyph.mjs demo auto | node actoglyph.mjs plan`. Read work.units, inspect the affected IDs and keep the unresolved contact action blocked.',
    '', '## MCP', '', 'A client operator can configure a local stdio server with `node actoglyph-mcp.mjs bundle.json`. Start at actoglyph_index. Use actoglyph_plan for blockers and actoglyph_inspect for one bridgeKey. Use actoglyph_draft to preview one authored behavior change. The CLI draft command returns the candidate bundle on stdout. Restart after changing the bundle.',
    '', '## Limits', '', 'Local checks use synthetic examples or an explicitly supplied bundle. They do not execute actions, approve implementation or upload designs.', ''
  ].join('\n'),{headers:{'Content-Type':'text/plain; charset=utf-8'}});
}
