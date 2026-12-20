#!/usr/bin/env node
if (process.argv[2] === 'mcp') {
  process.argv.splice(2, 1);
  await import('./actoglyph-mcp.mjs');
} else {
  await import('./actoglyph.mjs');
}
