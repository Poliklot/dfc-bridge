export function GET({site}) {
  const root = new URL(import.meta.env.BASE_URL.replace(/\/?$/, '/'),site);
  const links = [
    ['Agent skill and CLI workflow','SKILL.md'],
    ['Standalone offline CLI for Node.js','actoglyph.mjs'],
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
    '', '## Limits', '', 'Local checks use synthetic examples or an explicitly supplied bundle. They do not execute actions, approve implementation or upload designs.', ''
  ].join('\n'),{headers:{'Content-Type':'text/plain; charset=utf-8'}});
}
