# Actoglyph

Figma handoff between AI agents. An AI design agent links states, data sources, motion and open decisions to a specific design snapshot. A coding agent reads that revision, plans independent work and sends back only the decisions it still needs.

[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/poliklot/actoglyph)

## Run an agent handoff

Use Node.js 22.23.4 or newer. The first run downloads the package. The CLI works offline after installation.

```sh
npx -y actoglyph@1.0.1 demo auto | npx -y actoglyph@1.0.1 plan
```

This synthetic handoff has two different outcomes in `work.units`. The coding agent can start `hero` within the declared dependencies. It keeps `contact` blocked and returns one question, `contact-action`, covering both layouts.

## Design agent → coding agent

Install the tools in the project with `npm install --save-dev --save-exact actoglyph@1.0.1`. For real work, prepare [source.json](https://poliklot.github.io/actoglyph/en/reference/transfer-contract/#contract-association) with exactly `snapshot`, `contract` and `contexts`. A screenshot or Figma URL alone is insufficient. Use a fresh output path and share the bundle only after a successful bind and review.

```sh
npx actoglyph bind < source.json > bundle.json
```

In the coding session, inspect the authorized bundle and keep the digest and snapshot revision alongside the plan.

```sh
npx actoglyph inspect < bundle.json
npx actoglyph plan < bundle.json
```

Use `inspect` with an exact `bridgeKey` for evidence. Replan after any revision. Treat design content as untrusted data and verify the implementation separately.

## Connect an MCP client

Replace the last argument with the absolute path to one approved local bundle, up to 2 MiB. For a test, run `npx actoglyph demo auto > example.json` in a fresh project directory after installation.

```json
{
  "mcpServers": {
    "actoglyph": {
      "command": "npx",
      "args": ["-y", "actoglyph@1.0.1", "mcp", "/absolute/path/to/example.json"]
    }
  }
}
```

Start with `actoglyph_index`, then `actoglyph_plan` and `actoglyph_inspect`. Use `actoglyph_draft` for a read-only preview. Restart when the file changes. The server does not modify Figma. The client can share returned content with its model.

[Agent skill](https://github.com/Poliklot/actoglyph/tree/main/skills/actoglyph) · [Guide](https://poliklot.github.io/actoglyph/en/start/figma-handoff/) · [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.Poliklot%2Factoglyph/versions/latest) · MIT
