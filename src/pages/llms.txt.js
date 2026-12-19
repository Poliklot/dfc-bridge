export function GET({site}) {
  const root = new URL(import.meta.env.BASE_URL.replace(/\/?$/, '/'),site);
  const links = [
    ['Check Figma interactions before coding, with Codex or Claude Code','en/start/figma-handoff/'],
    ['Передача поведения интерфейса из Figma ИИ-агенту','ru/start/figma-handoff/'],
    ['将 Figma 交互交给编程智能体','zh/start/figma-handoff/'],
    ['Installable Agent Skills index with archive digest','.well-known/agent-skills/index.json'],
    ['Agent skill and CLI workflow','SKILL.md'],
    ['Standalone offline CLI for Node.js','actoglyph.mjs'],
    ['Read-only MCP server for one authorized local bundle','actoglyph-mcp.mjs'],
    ['File checksums and entry points','agent.json'],
    ['Figma handoff quick start in Markdown','markdown/en/start/figma-handoff.md'],
    ['Connect a button to its destination','markdown/en/guides/interactions-and-targets.md'],
    ['Record retry and failure states','markdown/en/guides/state-machines-and-reactions.md'],
    ['Describe motion and reduced motion','markdown/en/guides/motion-and-scroll.md'],
    ['Link UI content to data','markdown/en/guides/data-and-visualization.md'],
    ['Transfer contract and source precedence','en/reference/transfer-contract/#contract-association'],
    ['Authoring schema','schema/bridge.schema.json'],
    ['Snapshot schema','schema/handoff.schema.json'],
    ['Association schema','schema/contract-association.schema.json'],
    ['Layer tags','data/tags.json'],
    ['Automatic retry example','examples/auto-actoglyph.json'],
    ['Manual retry example','examples/manual-actoglyph.json']
  ];
  return new Response(['# Actoglyph', '',
    '> Actoglyph carries Figma actions, state transitions, data, motion and open questions between design and coding agents.',
    '', 'For a supplied Actoglyph bundle, inspect identities and plan work before coding. A screenshot or plain Figma URL alone cannot be inspected as a bundle.',
    '', '## Start here', '', ...links.map(([label, path]) => '- ['+label+']('+new URL(path,root).href+')'),
    '', '## Offline example', '', 'Run `node actoglyph.mjs demo auto | node actoglyph.mjs plan`. Read work.units, inspect the affected IDs and keep the unresolved contact action blocked.',
    '', '## MCP', '', 'A client operator can configure a local stdio server with `node actoglyph-mcp.mjs bundle.json`. Start at actoglyph_index. Use actoglyph_plan for blockers and actoglyph_inspect for one bridgeKey. Use actoglyph_draft to preview one authored behavior change. The CLI draft command returns the candidate bundle on stdout. Restart after changing the bundle.',
    '', '## Limits', '', 'Local checks use synthetic examples or an explicitly supplied bundle. They do not execute actions, approve implementation or upload designs.', ''
  ].join('\n'),{headers:{'Content-Type':'text/plain; charset=utf-8'}});
}
