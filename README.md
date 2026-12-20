<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/actoglyph-lockup-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/brand/actoglyph-lockup-light.svg">
    <img alt="Actoglyph" src="assets/brand/actoglyph-lockup-light.svg" width="420">
  </picture>
</h1>

## What happens after the click? The design tells you.

Actoglyph is an open design language for AI agents. A design agent connects Figma layers to actions, links, states, data and motion. The next agent can read those decisions and spot open questions before writing code.

Actoglyph Assistant v1.0.0 keeps the same Figma plugin ID. The Community listing may still show an earlier name or version.

[Actoglyph Assistant](https://www.figma.com/community/plugin/1654485530503673254) is the optional companion Figma plugin for tagging and checking supported rules. The methodology works without it; a source-design check does not generate or certify a working application.

Languages: [English](README.md) · [Русский](README.ru.md) · [中文快速入门](docs/zh/00-designer-quick-start.md)

**Documentation site:** [poliklot.github.io/actoglyph](https://poliklot.github.io/actoglyph/)

## Read a Figma handoff with a coding agent

[Set up the Figma handoff skill](docs/26-figma-handoff.md) to check which actions a coding agent can implement and which still need a decision. With Node.js 22.23.4 or newer, preview the public skill from a project directory before installing it.

```sh
npx skills@1.11.0 add Poliklot/actoglyph --list
```

From this checkout with Node.js 22.23.4 or newer, run the synthetic example offline. Change `auto` to `manual` to see how the retry decision changes. Use `inspect` without a key to list identities and open questions.

```sh
node bin/actoglyph.mjs demo auto | node bin/actoglyph.mjs inspect hero
```

For local MCP, run `npm ci`, `npm run content:sync` and `node scripts/agent-build.mjs` in that order. Configure the client to launch `node` with the absolute paths to `public/actoglyph-mcp.mjs` and one approved bundle. The client can discover the index, plan independent work, inspect an identity and preview an authored change. Restart when the bundle changes. The server reads one file and never writes to Figma.

[MCP server](bin/actoglyph-mcp.mjs) · [MCPB](https://poliklot.github.io/actoglyph/actoglyph.mcpb) · [npm 1.0.0](https://www.npmjs.com/package/actoglyph/v/1.0.0) · [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=actoglyph) · [Codex](.agents/plugins/marketplace.json) · [Claude Code](.claude-plugin/marketplace.json) · [SKILL.md](skills/actoglyph/SKILL.md) · [CLI](bin/actoglyph.mjs) · [JSON Schema](validator/bridge.schema.json)

## Where to start

Do not read the documentation front to back. Choose your task:

| I want to… | Start here | Then use |
| --- | --- | --- |
| prepare a design for the first time | **[Designer quick start](docs/00-designer-quick-start.md)** | [Actoglyph by example](examples/README.md) |
| review a design before handoff | **[Designer checklist](docs/17-designer-checklist.md)** | [Full preflight review](docs/08-preflight-checklist.md) |
| resolve one specific question | **[Example catalog](examples/README.md)** | [Tag grammar](docs/13-tag-grammar.md) |
| build a validator or adapter | **[Transfer contract](docs/04-transfer-contract.md)** | [Validation and autochecks](docs/11-validation-and-autochecks.md) |

> **Recommended designer path:** quick start → matching example → checklist. The full specification is reference material, not a prerequisite.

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

Now the reader can see that `contact-button` is the same control at both widths and should open `contact-modal`. Figma still holds the actual layout. The action tag declares the intended behavior; it does not wire up a prototype or implement the modal. This tree is a naming excerpt, not a complete handoff: modal states, closing behavior, and layout still need to be prepared and checked.

## Core idea

Use the information where it belongs:

1. **Build the real structure in Figma.** Use its hierarchy, Auto Layout, components, variants, and layout settings. Do not copy these native properties into hand-written metadata.
2. **Use stable names and short tags for meaning.** Names connect the same element across widths. Tags identify a page or section, a link destination, an action, a state, or an intentional exception.
3. **Add structured `bridge` metadata when short tags are not enough.** For example, describe a data schema, conditional behavior, accessibility requirements, or a different mobile composition here—not in a growing layer name. This is also where open questions and delivery evidence are recorded.

By default, the same element keeps its key and logical parent across prepared widths. If the composition changes, declare the mapping rather than silently replacing the tree. Record unresolved decisions instead of inventing answers.

## Why Actoglyph exists

A picture shows how an interface looks. It does not reliably say whether two buttons are the same control, whether a mobile layout changes the content, or what should happen after a click. Actoglyph makes those decisions explicit so another person or tool can implement and check them.

Actoglyph is not tied to any specific platform. It does not prescribe a particular framework, CMS, visual editor, runtime, or design-to-code tool. Target adapters may map the same contract to HTML/CSS, React, Vue, mobile UI, internal tools, or any other implementation surface.

<figure class="bridge-lesson-figure bridge-lesson-diagram">
<img src="assets/tutorial/diagrams/dfc-bridge-coverage-map-en.svg" alt="Design and contract lead to separate source-check and implementation/runtime-QA paths" loading="lazy" width="481" height="947" />
<figcaption>Start with the evidence: native Figma properties describe the design, short tags anchor intent, and structured bridge metadata records richer decisions. Follow the source-check and implementation paths separately. A source report covers declared rules in its scope; it is not runtime approval or proof of WCAG conformance. <a href="assets/tutorial/diagrams/dfc-bridge-coverage-map-en.svg">Open full size</a>.</figcaption>
</figure>

**No blind spots** does not mean every answer is known immediately. It means every relevant unknown is explicit, scoped, owned, assigned a blocking status and review point, and given a safe fallback.

## Full documentation

### Practice

- [Visual introduction: why handoff decisions matter](docs/25-visual-walkthrough.md)
- [Designer quick start](docs/00-designer-quick-start.md)
- [Actoglyph by example](examples/README.md)
- [Designer checklist](docs/17-designer-checklist.md)
- [Full preflight review](docs/08-preflight-checklist.md)
- [Common designer mistakes](docs/09-common-designer-mistakes.md)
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

Actoglyph is a methodology, not a tool or a platform adapter. You can apply it without a plugin.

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
