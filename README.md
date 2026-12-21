<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/actoglyph-lockup-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/brand/actoglyph-lockup-light.svg">
    <img alt="Actoglyph" src="assets/brand/actoglyph-lockup-light.svg" width="420">
  </picture>
</h1>

## Figma to code, from one AI agent to another

**Actoglyph is an open format for passing Figma designs between AI agents.** An AI design agent binds UI states, data sources, motion and unresolved decisions to a specific Figma snapshot. A coding agent takes one JSON bundle into a fresh session, checks the revision and plans implementation without the original chat history.

[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/poliklot/actoglyph)

[Agent setup](https://poliklot.github.io/actoglyph/en/start/figma-handoff/) · [Русский](README.ru.md) · [中文](https://poliklot.github.io/actoglyph/zh/start/figma-handoff/)

## Run a handoff

Use Node.js 22.23.4 or newer with network access for the first npm download. The first command supplies a synthetic design agent bundle. The second returns the coding agent’s plan.

```sh
npx -y actoglyph@1.0.1 demo auto | npx -y actoglyph@1.0.1 plan
```

In `work.units`, the agent can start `hero` within the declared dependencies. It keeps `contact` blocked. Both layouts share `contact-action`, so the agent can raise one question with both source references.

## Where to start

| Agent task | Input | Result |
| --- | --- | --- |
| [AI design agent](docs/00-designer-quick-start.md) prepares a handoff | Snapshot, authored contract and context mapping | `bind` links decisions to one revision |
| [Coding agent](docs/26-figma-handoff.md) plans implementation | One authorized JSON bundle | `inspect` lists identities and `plan` maps dependencies and blockers |
| Agent reviews a change | Pinned revision and proposed behavior record | `draft` previews a change before writing |

For MCP, configure `npx -y actoglyph@1.0.1 mcp /absolute/path/to/bundle.json`. Start with `actoglyph_index` and `actoglyph_plan`. The server reads only the selected file. Restart and replan after a change. A screenshot or plain Figma URL alone cannot supply the linked bundle.

[MCP server](bin/actoglyph-mcp.mjs) · [MCPB](https://poliklot.github.io/actoglyph/actoglyph.mcpb) · [npm 1.0.1](https://www.npmjs.com/package/actoglyph/v/1.0.1) · [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=actoglyph) · [Codex](.agents/plugins/marketplace.json) · [Claude Code](.claude-plugin/marketplace.json) · [SKILL.md](skills/actoglyph/SKILL.md) · [CLI](bin/actoglyph.mjs) · [JSON Schema](validator/bridge.schema.json)

<details>
<summary>Example on request — verify a target across two layouts</summary>

## Minimal example

The “Contact” button appears on a wide and a narrow version of the home page. Give it the same stable name and the same real modal target in both. These are Figma layer names; the parts in square brackets are tags, not visible button text:

```text
home [page=home] [route=/] [bp=1440] [view=default]
  hero [section=home-hero]
    contact-button [action=modal:contact-modal]
  contact-modal [modal=contact-modal]

home [page=home] [route=/] [bp=375] [view=default]
  hero [section=home-hero]
    contact-button [action=modal:contact-modal]
  contact-modal [modal=contact-modal]
```

The coding agent can now verify that `contact-button` is the same control at both widths and should open `contact-modal`. Figma still holds the actual layout. The action tag declares the intended behavior; it does not wire up a prototype or implement the modal. This tree is a naming excerpt, not a complete handoff: modal states, closing behavior, and layout still need to be prepared and checked.

</details>

## Core idea

The AI design agent prepares the source in three steps. The coding agent can then trace each decision back to its layer or contract entry.

1. **Build the real structure in Figma.** Use its hierarchy, Auto Layout, components, variants, and layout settings. Do not copy these native properties into hand-written metadata.
2. **Use stable names and short tags for meaning.** Names connect the same element across widths. Tags identify a page or section, a link destination, an action, a state, or an intentional exception.
3. **Add structured `bridge` metadata when short tags are not enough.** For example, describe a data schema, conditional behavior, accessibility requirements, or a different mobile composition here—not in a growing layer name. This is also where open questions and delivery evidence are recorded.

By default, the same element keeps its key and logical parent across prepared widths. If the composition changes, declare the mapping rather than silently replacing the tree. Record unresolved decisions instead of inventing answers.

## Why Actoglyph exists

A coding agent can trace a decision to its source, find the affected scope and ask for missing evidence. When the snapshot or contract changes, it can plan again. Test the running application separately.

<figure class="bridge-lesson-figure bridge-lesson-diagram">
<img src="assets/tutorial/diagrams/dfc-bridge-coverage-map-en.svg" alt="Design and contract lead to separate source-check and implementation/runtime-QA paths" loading="lazy" width="481" height="947" />
<figcaption>Start with the evidence: native Figma properties describe the design, short tags anchor intent, and structured bridge metadata records richer decisions. Follow the source-check and implementation paths separately. A source report covers declared rules in its scope; it is not runtime approval or proof of WCAG conformance. <a href="assets/tutorial/diagrams/dfc-bridge-coverage-map-en.svg">Open full size</a>.</figcaption>
</figure>

**No blind spots** does not mean every answer is known immediately. It means every relevant unknown is explicit, scoped, owned, assigned a blocking status and review point, and given a safe fallback.

## Full documentation

### Practice

- [Inspect the design agent’s layers in Figma](docs/25-visual-walkthrough.md)
- [Prepare layers as an AI design agent](docs/00-designer-quick-start.md)
- [Actoglyph by example](examples/README.md)
- [Preflight for the design agent](docs/17-designer-checklist.md)
- [Full preflight review](docs/08-preflight-checklist.md)
- [Common authoring errors](docs/09-common-designer-mistakes.md)
- [Hard cases and edge cases](docs/10-hard-cases-and-edge-cases.md)

### Core rules

- [Design rules](docs/01-design-rules.md)
- [Layer naming and identity](docs/02-layer-naming-and-identity.md)
- [Responsive breakpoints](docs/03-responsive-breakpoints.md)
- [Interactions and targets](docs/05-interactions-and-targets.md)
- [Wrapper policy](docs/06-wrapper-policy.md)
- [Height and overflow](docs/07-height-and-overflow.md)
- [Components, UI Kit, and Page Sections](docs/14-components-and-ui-kit.md)
- [Page routing and views](docs/15-page-routing-and-views.md)
- [Data and visualization](docs/20-data-and-visualization.md)
- [Motion and long scroll](docs/21-motion-and-scroll.md)
- [State machines and reactions](docs/22-state-machines-and-reactions.md)

### Reference and tooling

- [Terminology](docs/18-terminology.md)
- [Team adoption](docs/19-team-adoption.md)
- [Tag grammar](docs/13-tag-grammar.md)
- [Transfer contract](docs/04-transfer-contract.md)
- [Variation axes](docs/16-variation-axes.md)
- [Validation and autochecks](docs/11-validation-and-autochecks.md)
- [Validator rule catalog](validator/rules.json)
- [Project roadmap](docs/12-project-roadmap.md)
- [Brand system](docs/brand-system.md)
- [Accessibility profile (WCAG 2.2 AA)](docs/23-accessibility-profile.md)
- [Delivery lifecycle and deviations](docs/24-delivery-lifecycle.md)

## Tooling

AI agents can use the format through the CLI, MCP or the portable skill. The Figma plugin is optional.

[Actoglyph Assistant](https://www.figma.com/community/plugin/1654485530503673254) is the optional companion Figma plugin. Its installable build is public in Figma Community, while its implementation repository is private. The methodology, documentation, schemas, checklists, and rule catalog in this repository remain open under MIT.

The catalog contains **107 rules**. Public coverage snapshots record two exact, non-additive emitted-rule unions: Page Check covers **42** (40 automatic and 2 heuristic), while **Check selected section** covers **26** (24 automatic and 2 heuristic; 20 local and 6 selected-variant). Both include the blocking source-structure rules; structured and manual coverage remains explicit.

## Local development

Use Node.js from [`.nvmrc`](.nvmrc), then install exactly from the lockfile:

```bash
nvm use
npm ci
npm run dev
```

Run the complete verification pipeline before a pull request:

```bash
npm test
npx playwright install chromium # first local run only
npm run test:e2e
npm audit
```

Canonical EN/RU/ZH content lives in `docs/`, `docs/ru/`, `docs/zh/`, and `examples/`. Do not edit generated files under `src/content/docs/`; `npm run content:sync` recreates them from [`validator/site-content.json`](validator/site-content.json). Use `SITE_BASE=/ npm run build` when testing a root-hosted build.

See [CONTRIBUTING.md](CONTRIBUTING.md) for contract-change rules and the complete review flow, and [CHANGELOG.md](CHANGELOG.md) for public methodology releases.

## Brand

[Identity and usage](docs/brand-system.md) · [Six principles](docs/18-terminology.md)

## License

MIT.
