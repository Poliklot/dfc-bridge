# Actoglyph transfer contract

The Actoglyph Contract records the decisions that names and Figma properties cannot fully explain: data, responsive transformations, interaction outcomes, and delivery evidence. It connects the source design to implementation and QA without depending on one target platform.

Use this reference when building an integration or preparing a structured handoff. If you are preparing your first design page, start with the [designer quick start](00-designer-quick-start.md). Below, the envelope defines what travels together, identity mappings connect it to the design, and validation checks whether those connections hold. The structured envelope and [JSON Schema](../validator/bridge.schema.json) may evolve before 1.0, so every exchange pins `contractVersion`, `methodologyVersion`, and `rulesVersion`.

## Two complementary surfaces

Actoglyph deliberately avoids turning layer names into a database.

### Short layer tags

A designer uses a small grammar for intent that must remain visible while browsing the design:

```text
catalog [page=catalog] [route=/catalog] [bp=1200] [view=default]
  products [section=product-results]
    product-grid [collection=products]
      product-card-oak-chair [item=product]
  filter [action=state:filters-open]
```

Tags locate pages, variants, sections, links/actions, targets, fields, collections, visual policy, overflow, and explicit exceptions. They do not carry a data schema, state graph, motion timeline, accessibility test plan, or delivery history.

### Structured `bridge` metadata

Rich intent lives in one namespaced object. It references the stable identities visible in the design and may be stored as Figma plugin data, a sidecar JSON file, or an adapter payload. It must travel with the handoff and be validated as a unit.

```text
Figma/source metadata + short Actoglyph anchors + structured bridge metadata
                                ↓
                    one transferable contract
```

Do not invent new flat tags when a structured field already exists.

<figure class="bridge-lesson-figure bridge-lesson-diagram">
<img src="../assets/tutorial/diagrams/dfc-bridge-coverage-map-en.svg" alt="Design and contract lead to separate source-check and implementation/runtime-QA paths" loading="lazy" width="481" height="947" />
<figcaption>Start with the evidence: native Figma properties describe the design, short tags anchor intent, and structured bridge metadata records richer decisions. Follow the source-check and implementation paths separately. A source report covers declared rules in its scope; it is not runtime approval or proof of WCAG conformance. <a href="../assets/tutorial/diagrams/dfc-bridge-coverage-map-en.svg">Open full size</a>.</figcaption>
</figure>

## Required envelope

A complete payload has a `bridge` root. The core envelope includes:

| Field | Purpose |
| --- | --- |
| `contractVersion` | Version of the structured payload shape. |
| `methodologyVersion` | Actoglyph release used to prepare the transfer. |
| `rulesVersion` | Rule catalog version used for validation. |
| `source` | Tool, file/page, immutable revision, and capture context. |
| `context` | Declared transfer scope, product/page context when applicable, included axes, and external dependencies. |
| `identity` | Mapping across role, template, design instance, runtime data, and target implementation. |
| `structure` | Logical trees in declared responsive/data contexts. Native Figma node type, layout mode, positioning, and asset boundaries remain source evidence validated alongside this tree. |
| Contract modules | `data`, `responsive`, `interaction`, `motion`, `accessibility`, `capabilities`, and `lifecycle` as applicable. |
| `openQuestions` | Known unknowns with owner, scope, blocking status, review point, and fallback. |
| `exceptions` | Intentional source/contract exceptions with impact and mitigation. |

An omitted module means “not applicable” only when the scope proves that it is not applicable. It must not mean “nobody checked.”

## Identity is a mapping, not one overloaded id

A single name cannot safely represent every identity involved in transfer. Actoglyph separates five dimensions:

| Dimension | Question | Example |
| --- | --- | --- |
| `role` | What logical job does this element perform? | data item / product |
| `template` | Which reusable definition owns its shape and behavior? | `product-card` |
| `designInstance` | Which authored occurrence is this in the design and contexts? | `product-card-oak-chair` |
| `runtimeData` | Which record-key rule/fixture binds content at runtime? | collection `products`, key field `sku` |
| `target` | Which implementation entity realizes it? | web component `ProductCard` |

`bridgeKey` connects contract references; it does not collapse those dimensions. The value `[item=product]` is a repeatable role/type, not a unique design fixture or runtime record id. A positional name like `product-card-3` may be a temporary design fixture identity, but it must never become the runtime record key. Sorting, filtering, pagination, live updates, and duplicate-looking records require a stable product key.

Interaction targets are different: a reaction refers to the `bridgeKey` of a modal, state, form, route, or element. The `identity.elements[].target` field maps an element to implementation code or another target platform.

## Canonical illustrative payload

Read this example as a map of how modules fit together, not as a complete project to copy unchanged. It illustrates references whose full definitions are outside the excerpt. Real payloads include only applicable modules, keep the same namespaced shape, and resolve their references. For a complete executable fixture in the repository, use `validator/examples/bridge-contract.valid.json`.

```json
{
  "bridge": {
    "contractVersion": "0.2.0",
    "methodologyVersion": "0.15.0",
    "rulesVersion": "0.5.1",
    "source": {
      "tool": "figma",
      "fileKey": "example-file-key",
      "pageId": "12:4",
      "pageName": "Catalog",
      "versionId": "figma-version-2026-08-13T10:20Z",
      "capturedAt": "2026-08-13T10:25:00Z"
    },
    "context": {
      "transferId": "catalog-default",
      "page": "catalog",
      "route": "/catalog",
      "view": "default",
      "axes": { "locale": "en-US", "theme": "light" },
      "contextIds": ["catalog-1200", "catalog-360"]
    },
    "identity": {
      "elements": [{
        "bridgeKey": "product-card-oak-chair",
        "role": { "kind": "data-item", "semantics": "product" },
        "template": {
          "templateKey": "product-card",
          "sourceComponentId": "55:8",
          "sourceComponentName": "UI Kit / Product Card"
        },
        "designInstance": {
          "designInstanceKey": "product-card-oak-chair",
          "sourceNodes": [
            { "contextId": "catalog-1200", "nodeId": "401:72", "layerPath": ["Catalog / 1200", "product-grid", "product-card-oak-chair"] },
            { "contextId": "catalog-360", "nodeId": "509:21", "layerPath": ["Catalog / 360", "product-grid", "product-card-oak-chair"] }
          ]
        },
        "runtimeData": {
          "collection": "products",
          "keyField": "sku",
          "fixtureKey": "oak-chair",
          "runtimeDataKey": "sku:CHAIR-OAK-01"
        },
        "target": {
          "platform": "web",
          "kind": "component",
          "targetKey": "ProductCard",
          "locator": "src/catalog/ProductCard"
        }
      }]
    },
    "structure": {
      "contexts": [
        { "id": "catalog-1200", "rootIdentity": "catalog", "tree": { "product-results": ["product-grid", "filter-button"] } },
        { "id": "catalog-360", "rootIdentity": "catalog", "tree": { "product-results": ["product-grid", "filter-button"] } }
      ]
    },
    "data": {
      "displays": [{
        "displayId": "product-grid",
        "purpose": "Browse products matching the active catalog query",
        "source": { "owner": "catalog-service", "dataset": "products", "refresh": "request" },
        "dimensions": [{ "key": "sku", "type": "string" }],
        "measures": [{ "key": "price", "type": "decimal", "currency": "USD" }],
        "format": { "locale": "user", "currencyDisplay": "symbol" },
        "states": ["loading", "empty", "error", "partial", "stale"]
      }]
    },
    "responsive": {
      "defaultPolicy": "same-tree",
      "contexts": [
        { "id": "catalog-1200", "driver": "viewport", "width": 1200 },
        { "id": "catalog-360", "driver": "viewport", "width": 360 }
      ],
      "transformations": [{
        "id": "comparison-table-to-disclosures",
        "fromContext": "comparison-wide",
        "toContext": "comparison-narrow",
        "when": { "driver": "container", "container": "comparison-panel", "condition": "max-width: 480px" },
        "mappings": [{ "source": ["comparison-table"], "target": ["comparison-disclosures"], "semantics": "same-records-and-fields" }],
        "preserves": ["content", "actions", "field-relationships", "selection", "accessible-names"],
        "readingOrder": ["comparison-heading", "comparison-disclosures"],
        "focusOrder": ["comparison-disclosure-trigger:*"],
        "stateTransfer": "preserve-selection-and-open-record",
        "history": "no-new-entry"
      }]
    },
    "interaction": {
      "stateMachines": [{
        "id": "catalog-filter",
        "initial": "idle",
        "states": ["idle", "pending", "results", "empty", "failure"],
        "transitions": [{
          "id": "apply-filter",
          "from": ["idle", "results", "empty", "failure"],
          "event": { "type": "submit", "source": "catalog-filter-form" },
          "pending": { "to": "pending", "duplicateEvent": "replace-with-latest" },
          "outcomes": {
            "success": { "to": "results", "focus": "results-heading", "announce": "Results updated" },
            "empty": { "to": "empty", "focus": "results-heading" },
            "failure": { "to": "failure", "focus": "filter-error", "retry": "preserve-values" }
          },
          "history": "replace-query"
        }]
      }]
    },
    "motion": { "sequences": [] },
    "capabilities": {
      "profiles": [{
        "id": "mobile-low-bandwidth",
        "target": { "platform": "web", "runtime": "browser" },
        "essentialExperience": ["product-name-and-price", "filter-and-open-product"],
        "supports": ["responsive-images", "offline-cache"],
        "unsupported": [{ "capability": "scroll-timeline", "fallback": "static-scenes", "owner": "storefront" }],
        "assets": [{
          "element": "product-image",
          "width": 960,
          "height": 960,
          "formats": ["avif", "webp", "jpeg"],
          "quality": "product-detail-visible",
          "artDirection": "square-crop-with-subject-safe-area",
          "loading": { "priority": "results-dependent", "poster": null, "strategy": "lazy-outside-first-window" }
        }],
        "data": { "expectedItems": 48, "maximumItems": 10000, "virtualizeAfter": 200, "strategy": "server-pagination" },
        "conditions": ["low-bandwidth", "offline", "data-saver", "low-power"],
        "budgets": [{ "metric": "initial-results-payload", "limit": 250, "unit": "KiB", "owner": "storefront", "measureAt": "release-qa" }]
      }]
    },
    "accessibility": {
      "profile": { "standard": "WCAG", "version": "2.2", "level": "AA" },
      "elements": [{
        "element": "product-grid",
        "name": "Catalog results",
        "readingOrder": ["results-heading", "active-filters", "product-grid", "pagination"],
        "testIds": ["catalog-results-keyboard", "catalog-results-reflow"]
      }]
    },
    "lifecycle": {
      "transferId": "catalog-default",
      "contractRevision": "7",
      "sourceRevision": "figma-version-2026-08-13T10:20Z",
      "targetRevision": "build-1842",
      "status": "qa",
      "owners": { "design": "catalog-design", "contract": "design-systems", "implementation": "storefront", "qa": "quality" },
      "requirements": ["REQ-CATALOG-017", "REQ-CATALOG-021"],
      "evidence": { "tests": ["catalog-grid-default", "catalog-grid-keyboard"] },
      "deviations": []
    },
    "openQuestions": [{
      "id": "OPEN-CATALOG-003",
      "scope": ["catalog", "offline"],
      "question": "May users open a product from stale cached results?",
      "owner": "catalog-product",
      "blocking": true,
      "due": "2026-08-18",
      "reviewAt": "contract-gate",
      "fallback": "Show cached results read-only and disable product navigation",
      "status": "open"
    }],
    "exceptions": []
  }
}
```

The layer tags in the example remain the human-visible anchors; the payload adds relationships and decisions that cannot fit safely in names.

## Same tree by default, transformation by declaration

`responsive.defaultPolicy` is `same-tree`. Geometry, Auto Layout direction, wrapping, order inside the same logical parent, and declared visibility may change without a structural mapping.

A topology or presentation change is valid only as a `responsive.transformations[]` record. It names source and result identities, the viewport/container condition, field/scene/action mapping, semantics preserved, reading and focus order, state transfer, and history behavior. If no transformation covers a difference, the difference is contract drift.

### Native layout remains required source evidence

The structured `bridge.structure` tree does not duplicate Figma's native `layoutMode`, node type, or positioning fields. A source validator reads those fields directly and applies the rule catalog:

- page roots always use native Auto Layout and cannot be `[asset]`;
- frame-built section roots and `Page Sections` source roots use Auto Layout unless the exact section is a legitimate opaque whole-visual asset;
- generic Auto Layout-capable containers with at least two visible meaningful flow children use Auto Layout;
- GROUP nodes are valid only inside a genuine opaque `[asset]` subtree;
- primitive/leaf geometry and placed INSTANCE internals are not treated as content-flow containers;
- `[decor]` identifies only the exact intended absolute visual node and never creates a structural exemption.

Page Check treats a placed INSTANCE as atomic and does not resolve its source component for the section-layout rule; audit the editable source root separately. An asset root still appears as one identity in the logical tree and one item in its parent's Auto Layout. A manual-layout exception with a reason may accompany a reported structural deviation, but it does not change the source evidence or turn a failing Page Check into a pass.

## Selected-section scope inside a legacy host

A team may apply Actoglyph to one new section without migrating the surrounding product. The boundary is an explicitly selected source root carrying a stable section identity:

```text
checkout-summary [section=checkout-summary]
```

Do not turn the section into a fake page. `[page]`, `[bp]`, `[view]`, and `[route]` remain page-root tags and must not be added merely to run validation. **Check selected section** traverses only the normalized selected root and its descendants. The result depends on what was selected:

- An editable `FRAME` or `COMPONENT` receives the full local source audit. A `GROUP` remains a blocking structural finding.
- If the selected section root itself is an `INSTANCE`, only boundary evidence is available and the result is Partial.
- An ordinary descendant `INSTANCE` is a trusted atomic boundary: its internals are not applicable to this traversal, so it does not lower Ready.
- An exact `[section=id] [asset]` root is a valid opaque whole-visual boundary. Internal layout is N/A.
- A section below a different non-page-root `[asset]` ancestor is an invalid Blocked scope: the check cannot pierce that inherited opaque boundary.

An illegal `[asset]` on a page root never creates opacity: Page Check reports that root separately and descendants remain inspectable. `[decor]` alone never stops traversal.

The structured scope records what was selected and what remains outside it. This is a **non-standalone fragment**; insert it into the required `bridge` envelope:

```json
{
  "context": {
    "project": "Legacy storefront section adoption",
    "scope": {
      "kind": "section",
      "rootIdentity": "checkout-summary",
      "boundary": "selected-subtree",
      "assetBoundary": "none",
      "hostCompliance": "legacy-out-of-scope",
      "selectionMode": "explicit-variants",
      "contextIds": ["summary-container-360", "summary-container-1200"],
      "readinessClaim": "section-source-only"
    },
    "externalDependencies": [{
      "id": "checkout-route-dependency",
      "kind": "route",
      "reference": "/checkout",
      "status": "deferred",
      "owner": "storefront-platform",
      "reviewAt": "host integration gate"
    }]
  },
  "responsive": {
    "defaultPolicy": "same-tree",
    "contexts": [
      {
        "id": "summary-container-360",
        "driver": "container",
        "width": 360,
        "label": "Container 360",
        "labelSource": "inferred-from-selected-root-width"
      },
      {
        "id": "summary-container-1200",
        "driver": "container",
        "width": 1200,
        "label": "Container 1200",
        "labelSource": "inferred-from-selected-root-width"
      }
    ]
  }
}
```

Read the scope fields as follows:

- `assetBoundary` is `none` for an editable or atomic source root and `selected-root-opaque` only when that exact selected section root carries `[asset]`. An ancestor asset boundary cannot form a valid section-scope contract.
- `single-root` declares one requested context and can be source-ready without inventing unrequested variants.
- `explicit-variants` means that the user explicitly selected two or more roots with the same `[section]` identity for comparison. The validator must not discover legacy siblings and silently expand scope.
- When a tool derives a context label from a selected root or container width, it records `labelSource: inferred-from-selected-root-width` rather than presenting the label as authored intent.

Separate local evidence from external dependencies:

- An action target resolved inside the selected roots is local.
- A complete valid `http:`, `https:`, `mailto:`, or `tel:` href is authored-resolved for section-source scope and does not cause Partial. Its runtime availability remains outside source validation.
- An incomplete or malformed external href is a blocking `interaction.href-invalid` finding, not Deferred.
- Internal routes/anchors, modal/state/form/reset targets, components, and data that require lookup outside the selected roots are neither “missing” nor proven. Link an external contract or record them in `externalDependencies` as deferred/unverified, then resolve them at the separate file/host integration check.

The complete executable example is [`bridge-section-contract.valid.json`](../validator/examples/bridge-section-contract.valid.json).

A successful section-scope contract means **section source ready for the declared selected contexts**. It never means that the legacy host page, routes, complete responsive set, end-to-end journey, implementation, product, or WCAG conformance is Actoglyph-ready.

## Saved developer snapshot (0.10.0 candidate)

Use this when a developer needs the checked source facts without rescanning Figma or passing the tree through an AI. This is the supported read-only handoff path in the 0.10.0 Assistant candidate, **not yet a published plugin update**. It supplements, rather than replaces, the product contract above.

1. In Figma, select an Actoglyph page root and run **Check page**, or select a tagged section (or a layer inside it) and run **Check selected section**. For multiple section contexts, explicitly select their roots. A page export includes that logical page's roots on the current Figma page; a section export never discovers siblings.
2. In the report, choose **Export snapshot**. This reruns the same check before read-only capture. Keep the selection unchanged until completion; a changed scope or repeated relevant edits cancel the operation. Verify that the downloaded JSON exists. A file-wide report cannot be exported through this button.
3. Give the developer the saved JSON and the matching Assistant package. With Node.js 22.12+ in the unpacked package, run:

```bash
node bin/dfc-bridge.mjs check snapshot.json > preflight.json
node bin/dfc-bridge.mjs manifest snapshot.json > manifest.json
```

`check` reruns the same Page/Section checker core without Figma, VM or AI. Exit `0` means source-scope Ready with the same recorded `(ruleId, severity, nodeId)` findings; `1` means findings or unverified scope/version; `2` means invalid input or usage. `manifest` verifies the packet and returns its saved facts without scanning Figma. The JS equivalents are `checkSnapshot(text)` and `developerManifest(text)` from `api/index.mjs`; both are asynchronous. Source Ready is not runtime, accessibility or product approval.

### What the packet records

The [handoff schema](../validator/handoff.schema.json) and [synthetic example](../validator/examples/handoff.valid.json) define `format: "dfc-bridge-handoff"`, `schemaVersion: 1`, a SHA-256 `revision`, plugin/catalog versions, source, scope, native nodes, dependencies, recorded preflight and coverage. `nodes` contains exactly the declared roots and captured structural descendants. `dependencies` preserves actual ancestors and referenced main components/ComponentSets, not their complete variant library. Native IDs remain distinct from logical `identity`; repeated identities are not deduplicated.

- `native` records available geometry, auto-layout, sizing, padding/gap, typography, opacity, fills, **strokes**, stroke alignment/weight, effects, style IDs, variable bindings/mode IDs, component properties, overrides, reactions and export settings.
- `tags` contains parsed authored name tags; flags are `true`. Missing intent remains unknown, not inferred from appearance or text. Rich product intent still belongs in structured `bridge` metadata, not invented tags.
- `coverage.unavailable` gives a node, field and reason for mixed/unreadable properties. Missing fields are not zero or proof of absence. Style/variable references are not resolved values; asset settings are not exported image bytes. Instance interiors remain atomic; content/runtime are `not-checked`; component variants are `not-exported`.

Repeated unchanged export is byte/hash deterministic: object keys are sorted, array order is preserved, timing and capture timestamps are omitted. The checksum detects accidental alteration, **not authorship or authenticity**. A missing `source.fileKey` is `null`, never a fabricated Figma link. The packet can contain private names, text and native properties: inspect it before sharing.

### Compatibility and next check

The consumer rejects unsupported format/schema, invalid references, cycles, unsafe keys and packets over 2 MiB. JSON nesting is bounded to 64 levels and native ancestry to 256 nodes. Capture is bounded to 10,000 nodes including dependencies; oversize exports fail visibly rather than truncate. Select a smaller section and export again. `check` requires the exact generator plugin/catalog versions; a mismatch or `scope.completeness: "partial"` is unverified, never Ready. Unseen nodes in a partial packet are not deletions. `full` means complete declared structural scope, not a complete product contract or all instance internals.

Explorer's **Import** accepts the same JSON, verifies its revision and preserves the original packet for **Export**. Its graph shows up to 1,000 native records and labels that limit; all native facts remain in the exported JSON. It displays the recorded preflight, not a new checker run. Existing curated Explorer v1 files still work unchanged; arbitrary File map payloads are not this format.

Next, review the recorded findings, unavailable facts and external dependencies, then perform the separate implementation/runtime checks. Resolved variables/styles, complete variant/state diffs, asset binaries/hashes, shared-state/data contracts, breakpoint content comparisons, chunked retrieval and incremental diffs remain outside this first snapshot increment; it does not complete the full developer package.

## Component inspection (0.10.1 candidate)

To implement a UI Kit component, first export the selected page/section using the **0.10.1 candidate** as above. This candidate writes `schemaVersion: 2`: the structural envelope stays unchanged, while `componentInspection` keeps separate read-only evidence for referenced main components and every native variant in each ComponentSet. Older v1 packets still validate; an older v1-only reader must reject v2 rather than silently discard inspection. The [synthetic component example](../validator/examples/handoff-components.valid.json) needs no private file or token. This is not a released plugin or a content audit.

In the matching package, run:

```bash
node bin/dfc-bridge.mjs components snapshot.json --expect State=Focus > components.json
```

The asynchronous JS equivalent is `componentManifest(text, { expected: [{ axis: "State", value: "Focus" }] })`. The command verifies the saved checksum, needs no Figma/AI/network and exits `0` for an inspectable report, not a readiness approval; invalid input/usage exits `2`. Read the report's `status`, `missing` and `unavailable` before implementation.

- `families` preserves native IDs/keys, source page, axes and property definitions/defaults; `matrix` lists actual `variantProperties`. `instances` keeps current `componentProperties` and `overrides` separate from those defaults. Local source links are provided only when the native source file is known; remote/unknown sources are not assigned the current file's URL.
- Each variant retains root and descendant geometry, layout, typography, opacity, fills **and strokes**, effects and radii. Empty `strokes: []` means no stroke paint; `strokeWeight` alone does not prove a border. Nested instances remain atomic. Bound Style/Variable names, source IDs, modes and resolved values are captured when the API provides them. Getter/library failures retain the readable geometry and add a node/field/reason, not an invented value or a failed whole family export.
- `diffs` compares every actual variant to a deterministic baseline: the first native ID, **not** an inferred Default. Use `--baseline nativeId` (JS `baselineId`) to choose another. Each change has both native node IDs and a field. Child-index paths compare render-tree positions, not logical identity: a changed type/name is a replacement. Root canvas `x/y` are retained as facts but excluded from visual state diffs.
- `--expect Axis=Value` is an explicit caller requirement, not a guessed tag. A missing requested state is `not-prepared`; unreadable variant metadata makes it `unknown`. The report never synthesizes Focus/Active or assumes that an unrequested state is required. Check the native matrix against your actual implementation requirements.

`coverage.componentVariants: "inspected"` describes this inspection, not complete component/content/runtime approval. The same 2 MiB and 10,000-record limits include inspection and instance records; export fails visibly instead of truncating. Next, resolve unavailable facts and missing required states, then review interaction, content and runtime separately. Asset binaries, unexposed instance content and incremental delivery still require separate work.

## Explicit content audit of saved slots

Use this separate opt-in check when two **explicitly corresponding** instance labels, values or images must be compared across contexts. Structural Ready does not inspect instance content. The audit reads saved v1/v2 native facts in the 0.10.1 candidate package; it neither opens Figma nor traverses instance interiors.

1. Export and inspect the snapshot as above. Exposed native TEXT `componentProperties` and root IMAGE `fills` are supported. Unexposed inner text/image overrides are **unavailable**, not inferred from defaults, names, position or `overrides` pointers.
2. Author a revision-pinned bindings file using the [schema](../validator/content-bindings.schema.json) and [synthetic bindings](../validator/examples/content-bindings.valid.json), paired with the [synthetic snapshot](../validator/examples/handoff-components.valid.json). `groups[].key` is an explicit content identity; each source provides `contextId`, native `instanceId` and named `slots`. A `text-property` slot names the exact native `property`; an `image-fill` slot names the exact root `fillIndex`. Separate `label` and `value` slot keys preserve their pairing. No new layer tag is introduced. Review the reported native breakpoint/page/view against the context you declared.
3. Run the saved-facts command, or call asynchronous `contentAudit(snapshotText, bindingsText)` from `api/index.mjs`:

```bash
node bin/dfc-bridge.mjs content snapshot.json bindings.json > content-audit.json
```

Only the same content/slot key is compared between the explicitly bound contexts. The baseline is the first explicit context ID in sorted order, not a guessed desktop/default. Equal values have no findings; text/image changes report both native instance IDs, main-component references, context and exact property/fill. Repeated images under different keys are not automatically errors. This does not determine whether a physical specification, claim or instruction is true.

The report separates recorded `sourcePreflight`, limited `interactionCoverage` and `contentCoverage: "explicit-bound-slots-only"`. Every scoped instance is listed in `uncheckedInstances`, including checked slot keys: its interiors remain uninspected. `contentReady` is always `false`, owner approval and runtime are `not-checked`. Missing bindings/values and partial snapshots remain Partial, never Content Ready or deletion evidence. Exit `0` means no differences in bound slots or explicitly reasoned differences; `1` means Review/Partial; `2` means invalid input/usage.

For an intentional responsive difference, add `{ "slotKey": "label", "reason": "…" }` to the changed context's `exceptions`. The difference and reason remain visible; this records intent, not owner approval. Bindings are limited to 64 KiB and must match `snapshotRevision`; after source changes, review and rebind explicitly rather than carrying a stale exception forward. Generated content/component reports are bounded to 2 MiB as well: reduce bindings or source scope if repeated values/defaults exceed the limit; no report is silently truncated. Next, resolve Review/Partial items and ask the content owner to approve the actual content separately.

<a id="visual-slots-and-original-image-export-0110-candidate"></a>

## Visual slots and original-image export

Use this path when a developer needs the exact original behind a native IMAGE fill, including a fill inside an instance. Published plugin **0.12.0** writes `schemaVersion: 4`; the visual protocol introduced in v3 remains readable, while v1/v2 have no visual export evidence. Start with the [synthetic visual snapshot](../validator/examples/handoff-visuals.valid.json), [request example](../validator/examples/visual-request.valid.json), and [byte-transfer schema](../validator/visual-assets.schema.json) without a private file or access token. Original delivery does not approve cropping or implementation.

1. Select the same logical page or section used for the saved-snapshot procedure above. In the report, choose **Export snapshot**, then save `snapshot.json`. Separate `visualInspection.nodes` traverses the actual render subtree, including instance/asset descendants; structural `nodes` and content-audit boundaries do not expand. The snapshot keeps exact native paints, `children`/`childIndex`, visibility/opacity, blend/mask/clip facts, transforms, `scaleMode`/`imageTransform`, and source dimensions where available. Missing getters or image dimensions carry reasons, not invented values.
2. Inspect the manifest and generate the first bounded request:

```bash
node bin/dfc-bridge.mjs visuals snapshot.json > visual-manifest.json
node bin/dfc-bridge.mjs visual-request snapshot.json > request.json
```

Each slot names native `nodeId`, `field` (`fills` or `strokes`), exact `index`, `imageHash`, and a revision-bound `nativePaintPath`. The complete paint arrays, including SOLID and hidden paints, remain in the snapshot in native order. One original may feed many slots; neither one paint nor one downloaded file implies one independent UI picture. `sourceExport: null` means that original has not been verified as delivered; `implementation: null` is an unresolved implementation mapping.

3. Keep that same page/section selected. In its report choose **Load asset / preview request** and open `request.json`. Save the downloaded asset packet. The candidate re-captures the scope under the existing stable-operation/selection fence; the UI refuses the packet if its snapshot revision differs. The request uses exact slot IDs, never names, similar images or export-list order.
4. Feed all received packet files back to the commands. `reloadRequests` lists the next missing byte range for each source; `visual-request` writes the first group of up to eight. Repeat step 3 only for missing ranges. An unavailable source remains an explicit slot/reason; do not loop around a persistent refusal. If the source or scope changes, export a new snapshot and discard the old revision's requests/packets.

```bash
node bin/dfc-bridge.mjs visuals snapshot.json packet-1.json packet-2.json > visual-manifest.json
node bin/dfc-bridge.mjs visual-request snapshot.json packet-1.json packet-2.json > next-request.json
node bin/dfc-bridge.mjs visual-extract snapshot.json NEW_OUTPUT_DIRECTORY packet-1.json packet-2.json
```

Extraction refuses an existing destination. It writes only complete verified originals under `images/<imageHash>.bin` plus `visual-manifest.json`; `.bin` preserves the actual original bytes, not an image conversion. Chunks have SHA-256 checksums; the reconstructed original must match Figma's native SHA-1 `imageHash`. That SHA-1 is platform identity, not an authentication guarantee. Missing ranges, conflicting lengths/bytes, foreign slots, stale revisions and checksum failures never become successful source delivery. Async `visualManifest(snapshotText, packetTexts)` provides the same report offline from `api/index.mjs`.

The snapshot/report limit remains 2 MiB and 10,000 native records including visual/component inspection; select a smaller section instead of silently truncating metadata. Requests are at most 16 KiB, eight source chunks of 64 KiB each. A source and all received decoded bytes per offline invocation are limited to 32 MiB; packet JSON is at most 2 MiB and all packet inputs at most 64 MiB. Larger or unsupported originals need a separately verified manual export. Native byte retrieval itself may allocate the full original before chunking.

The 0.12.0 baseline only links stack/repeated-source diagnostics to the native node when a file key exists; that link is not a rendered bitmap or computed occlusion result. Plugin 0.13.0 adds native PNG review and conservative same-node coverage diagnostics. Neither version deletes paints automatically or treats a repeated imageHash as redundant pixels.

`visualReady` stays `false`. `sources-exported`/exit `0` means only complete verified original delivery; `partial`/exit `1` identifies missing source/visual evidence, and exit `2` means invalid input or unsupported bounds. Generating a reload request exits `0` when one is available. Content truth, browser cropping/compositing, implementation mapping and runtime remain separate checks. Compositing from masks/clips or siblings outside the selected root is `externalCompositing: "not-checked"`; partial source scopes remain Partial, never deletion evidence. Next, bind these exact slots to implementation assets and compare the actual rendered crop/composite; do not close handoff from a source-only manifest.

<a id="native-preview-and-confirmed-manual-cleanup-0130-candidate"></a>

## Native preview and confirmed manual cleanup (plugin 0.13.0+)

Use **plugin 0.13.0 or later** when a designer wants to review a reported paint stack before manual cleanup. Obtain the published matching package; a checkout version alone does not prove release or native verification. Visual manifest v2 does not change snapshot v4 or the original-byte protocol. `fully-covered-paint-review` identifies a lower fill covered by a later opaque, NORMAL SOLID fill on the same node. The classifier requires known visibility/opacity, no mask/effects and supported blending; variable-bound/unknown paint behavior, IMAGE alpha coverage and general cross-node occlusion remain unproved. `repeated-source-review` is a question for the designer, not a deletion recommendation. `cleanupAllowed` stays `false` in the manifest.

1. Export a current snapshot from the matching plugin and inspect `visuals`. Copy the exact diagnostic `nodeId`, not a layer name or image-list position. Generate one preview request; replace the example ID with that node:

```bash
node bin/dfc-bridge.mjs visual-preview-request snapshot.json '12:1' > preview-request.json
```

2. Keep the same page/section selected. Choose **Load asset / preview request** in its report and open `preview-request.json`. Save the preview packet as `preview.json`. The plugin re-captures the stable scope and exports the actual node through native `exportAsync`, without cloning nodes or changing paints. A changed revision/selection, foreign node or cancelled operation cannot become a successful current preview. Native export refusal remains an explicit unavailable reason.
3. Build a new review directory, then open its `index.html` locally:

```bash
node bin/dfc-bridge.mjs visual-review snapshot.json preview.json NEW_REVIEW_DIRECTORY
```

The directory contains the exact received `native-preview.png`, paint facts/diagnostics in `review.json`, and a static, network-free HTML review. Existing directories are refused. The PNG has at most 512 px per edge and 1 MiB; its packet is at most 2 MiB. Scope/node/revision, PNG bounds and SHA-256 are checked. It is a native **node export**, not an editor screenshot, an original image source, an after-cleanup preview or an authenticated owner signature. Outside masks/compositing and full-size crop review remain separate.

4. Review the actual composite, exact zero-based indices and intended future states. Export a **fresh** snapshot from the same Figma file immediately before confirming. If the revision changed, obtain a new preview and review again. Confirm only chosen diagnostic slots with the exact preview digest from `review.json` and an explicit reason:

```bash
node bin/dfc-bridge.mjs visual-approve fresh.json preview.json --slot fills:0 --confirm-preview PREVIEW_SHA256 --reason 'Reviewed the native composite and approved this lower paint for manual removal.' > manual-confirmation.json
```

Repeat `--slot` for each approved paint. When native `fileKey` is unavailable, the command additionally requires `--same-source`; use it only after checking the actual file. This is reviewer-declared continuity, not proof of file identity. Partial scope, missing preview, stale revision, wrong digest, non-diagnostic/duplicate slots and linked Paint Styles cannot be confirmed. Repeated-source cleanup must retain an occurrence unless all selected occurrences have a separate opaque-cover diagnostic.

5. The confirmation records revision, source, native node ID, preview/paint-stack digests, exact slots and reason. It remains `manualOnly: true`, `applied: false`, `automaticCleanupAllowed: false` and `pixelEquivalence: "not-proven"`. **No command applies it to Figma.** In the checked file, manually remove only approved paints, highest native index first; native arrays run bottom-to-top, not necessarily in the panel's display order. Inspect the result at working size and re-export. Undo if the composite or intended future states differ. A confirmation file is a review record, not runtime/content/crop approval.

The [synthetic preview request](../validator/examples/visual-preview-request.valid.json) and [synthetic one-pixel packet](../validator/examples/visual-preview.valid.json) demonstrate the format only; they are not native Figma evidence. Offline APIs `visualPreviewRequest`, `visualReview` and `approveVisualCleanup` follow the same boundaries. `visual-review` exits `0` when PNG is available, `1` for explicit unavailability and `2` for invalid input; confirmation exit `0` records a decision, never an applied cleanup. Next, compare the actual post-edit native composite and the implementation separately.

## Section package, exact-ID retrieval and saved diff (0.12.0 candidate)

Use the **0.12.0 candidate** to hand off one authored section and its captured dependencies without passing the whole tree through an LLM. Select the section frame, run **Check selected section**, then **Export snapshot** in its report. Save an unchanged baseline as `before.json`; after a design change, export the same scope to `after.json`. The [synthetic v4 package](../validator/examples/handoff-package.valid.json) needs no client file or access token. Older v1/v2/v3 snapshots still validate, but missing inspection/binding evidence stays unknown.

`schemaVersion: 4` adds `sourceBindings` for ordinary render nodes, instance interiors, ancestors and captured component dependencies. The same native resolver supplies exact Style references/definitions and Variable references, collections, modes, `valuesByMode` and `resolveForConsumer` results; it does not infer values from variable names. Paint aliases retain their exact field/index path. Source bindings must cover the recorded native IDs and match their native Style IDs and alias paths. Mixed/unavailable getters remain explicit reasons. Native layout facts also retain available min/max sizing, alignment/grow, constraints, text case/decoration and paragraph spacing. This is read-only evidence, not a new semantic tag or owner approval. Mixed text-range facts and non-IMAGE/vector source exports are not newly covered.

1. Inspect package coverage and the first page of native IDs:

```bash
node bin/dfc-bridge.mjs package before.json > package-manifest.json
node bin/dfc-bridge.mjs records before.json > record-index.json
node bin/dfc-bridge.mjs record before.json '21:3' 0 > record-part.json
```

Replace the example ID with one from `records`. Always quote native IDs, especially instance IDs containing `;`. Each index page contains at most 32 records; pass the exact `nextCursor` string as the second `records` argument for the same immutable snapshot. A foreign/stale cursor is rejected. Record chunks contain up to 64 KiB of canonical JSON bytes in `base64`, chunk SHA-256, full `recordSha256`, total bytes, exact source pointers and `nextOffset`. Request subsequent offsets for that same revision/ID. Join the **bytes** before UTF-8 decoding (a Unicode character may span chunks), then verify the full digest. `not-recorded` means missing saved evidence, not deletion. This retrieves saved facts, not a live Figma node.

2. Change only the intended section/dependencies in Figma, re-export the same scope, then compare:

```bash
node bin/dfc-bridge.mjs diff before.json after.json > diff.json
node bin/dfc-bridge.mjs diff before.json after.json --id '21:3' > node-diff.json
```

Native IDs own correlation. A stroke, actual Hover-variant or resolved-variable change reports the affected `nodeId`, before/after record digests and precise `changedPaths`; use the record chunks for the actual values. Serialization source pointers are evidence locations, not identity, and do not alone mark unchanged records as modified. Child-index paths likewise are not inferred logical identity. Differences are observations, never an executable patch: `patchApplicable` is `false`.

Same non-null native file keys, page/scope roots, schema and generator versions, full scope and available facts give a complete comparison. Different known file keys block correlation. If the native file key is unavailable, the default result is Unverified; only after independently confirming the same source may an operator add `--same-source`. This records `sourceContinuity: "declared-by-caller"`, remains Partial and cannot override contradictory known keys. Partial/changed scopes or unavailable fields do not authorize removal. `not-observed`/`newly-observed` are not physical deletion/creation; even `left-captured-scope` can mean a node moved elsewhere in Figma.

3. Review declared tags/native reactions, recorded interaction questions and the generated `requiredDecisions`. Those diagnostics are not an authored, owned `bridge.openQuestions[]` contract. Shared-state/data graphs not supplied by an authored contract remain `not-provided`, with an unassigned question; two selectors are never linked from their captions. Attach the actual structured contract or an explicit not-applicable decision. Deliver original images through the visual-slot procedure above, not from a metadata-only snapshot. Then resolve source findings and obtain content, implementation and owner acceptance separately.

Node.js API: asynchronous `packageManifest(snapshotText)`, `recordIndex(snapshotText, cursor)`, `recordChunk(snapshotText, nodeId, offset)` and `diffPackages(beforeText, afterText, { sameSource, nodeId })` from `api/index.mjs`. `handoffReady` remains `false`; replayed `sourcePreflight` covers only the declared source scope. A valid manifest/index exits `0`, not Ready. Diff exits `0` for a complete changed/unchanged comparison, `1` for Partial/Unverified/Blocked; missing record evidence exits `1`; invalid input, cursor, offset or bounds exits `2`.

The source envelope and generated reports remain bounded to 2 MiB and 10,000 native records. Pagination/chunks apply to **saved record retrieval**, not unlimited native producer export or stitching partial packets into a deletion baseline. Oversize source export fails explicitly: reduce scope rather than silently drop dependencies. Long changed-path prefixes are charged before report serialization; an oversize diff must use a narrower query or raw record retrieval. Before distributing any runtime, require its exact native-verification record; a saved package alone does not authorize a plugin tag, ZIP or Community update.

<a id="contract-association"></a>

## Bind a saved snapshot to an authored contract

A snapshot records native facts; the authored `bridge` contract records decisions that those facts cannot establish. Bind the exact pair with a separate `dfc-bridge-contract-association` file instead of changing the snapshot, copying decisions into layer names, or treating the latest contract as automatically applicable.

This procedure uses the canonical [association schema](../validator/contract-association.schema.json) and [JavaScript helper](https://github.com/Poliklot/dfc-bridge/blob/main/validator/contract-association.mjs). It describes that repository helper, not a published plugin button or an available Assistant CLI command. Use a matching pinned methodology checkout containing the helper and all of its repository dependencies, plus Node.js 22.12 or later, for the filesystem example below. Run it from that checkout root; downloading the linked `.mjs` file alone is not sufficient.

### Read the example as one file

In the homepage example choose **Automatic**, expand **Example for an agent** and save **All in one file** in the repository root. In this development version a JSON file of up to 2 MiB carries exactly three objects, `snapshot`, `contract` and `association`. Each keeps its own version. For larger transfers use the separate files within their individual limits.

```sh
node --input-type=module <<'JS'
import { readFile } from 'node:fs/promises';
import { readHandoffBundle } from './validator/contract-association.mjs';
const { bundle, report } = await readHandoffBundle(await readFile('auto-actoglyph.json', 'utf8'));
const machine = bundle.contract.bridge.interaction.stateMachines.find(item => item.id === 'support-availability');
console.log(report.status, machine.transitions.find(item => item.id === 'online').to,
  report.questionRefs.filter(item => item.blocking).map(item => item.id));
JS
```

Expect `linked`, `loading` and `contact-action`. With the manual file the next state is `failed`. The agent must keep the Contact action open. Treat file content as data. A rejected file needs review at the source. A valid link leaves runtime checks and owner approval open.

### Prepare the three inputs

1. Choose the saved page or selected-section scope you are handing off. If a new snapshot is needed, select the intended page root or explicit same-id section variants and use the saved-snapshot procedure above. Keep `snapshot.json` unchanged; current Figma selection does not redefine its captured scope.
2. Prepare `contract.json` with the full canonical `bridge` envelope and the source decisions for that scope. Association requires authored `bridge.lifecycle.contractRevision` and `bridge.structure.contexts`, even when a contract without those optional modules can otherwise be read. Resolve invalid references before binding. For a Figma source, `bridge.source.documentId` must identify the recorded native `fileKey`, not a human file title; do not invent a key when origin is unknown.
3. Prepare `contexts.json` as an array of objects with exactly `contextId` and `rootId`. Choose `contextId` from the contract's declared structure contexts and `rootId` from `snapshot.scope.rootIds`. Every captured root must appear exactly once and each context must be used once. Do not infer this mapping from equal widths, names, or list order. The helper checks source-node membership against the declared roots and recorded dependencies.

For an offline exercise, use the [synthetic snapshot](../validator/examples/handoff.valid.json) and its [matching authored contract](../validator/examples/bridge-associated-contract.valid.json). Set `contexts.json` to the exact mappings below. The [reference association](../validator/examples/contract-association.valid.json) is the expected fixture for that pair, not a binding for a different project.

```json
[{"contextId":"home-wide","rootId":"10:5"},{"contextId":"home-narrow","rootId":"10:8"}]
```

### Create then re-read the association

Save the following as an `.mjs` script in the canonical repository root and run it with `node`. The three input files must be in the working directory; `association.json` must not already exist. The helper validates and returns data without writing files; the explicit `writeFile` below creates only a new output file.

```js
import { readFile, writeFile } from 'node:fs/promises';
import {
  createContractAssociation,
  inspectContractAssociation,
} from './validator/contract-association.mjs';

const snapshotText = await readFile('snapshot.json', 'utf8');
const contractText = await readFile('contract.json', 'utf8');
const contexts = JSON.parse(await readFile('contexts.json', 'utf8'));
const { association, report } = await createContractAssociation(
  snapshotText, contractText, { contexts },
);
console.log(JSON.stringify(report, null, 2));
await writeFile('association.json', JSON.stringify(association, null, 2), {
  flag: 'wx',
});
const savedReport = await inspectContractAssociation(
  snapshotText, contractText, await readFile('association.json', 'utf8'),
);
console.log(JSON.stringify(savedReport, null, 2));
```

The first report shows the checked pair, context mapping and limitations; the second checks the bytes actually saved. `linked` means the supported association checks passed for the recorded pair, not that the product is ready. A null native `fileKey` remains `unverified`: equal nulls are not proof that two exports came from one Figma file. A partial snapshot, unavailable evidence or unsupported optional contract meaning remains visible as `partial` or the more restrictive report status; do not hide it behind a successful file write. Invalid creation throws and produces no association; inspection returns diagnostics with paths for invalid or stale inputs.

To check an existing association, skip creation and call `inspectContractAssociation` with the saved snapshot, contract and association. The next step is to review the linked decisions and open questions, then obtain the required implementation and owner evidence. The report retains `handoffReady: false` and `readinessClaim: none`; linking does not change source preflight or approve content, runtime, accessibility or authorship.

### Revisions compatibility and limits

Association `schemaVersion: 1` contains `snapshotRevision`, `contractSha256`, `contractRevision`, `source`, `scope` and explicit `contexts`, alongside its format and version. `scope.rootIds` is the sorted unique complete root set. Unknown association fields or versions are rejected. The full contract digest uses canonical JSON: object keys are sorted, array order and string contents remain significant. Keep the digest outside the contract it identifies.

`bridge.source.revision` and `bridge.lifecycle.sourceRevision` remain authored native/source references. They are not automatically replaced by `snapshotRevision` or `contractSha256`; a file export digest and a native version label are different evidence. A changed snapshot or contract requires a newly checked association. Preserve the previous files rather than updating their digests in place to make a stale binding pass. SHA-256 verifies integrity, not the identity or approval of the author.

The helper bounds each input to 2 MiB of UTF-8 JSON, nesting depth 64 and 200,000 values; the report is also bounded to 2 MiB. Existing snapshot node limits remain in force. Over-limit inputs fail, not silently truncate. Optional contract extensions are retained in the digest but unsupported meaning is not treated as checked. Existing snapshot-only workflows remain available without an association. Loading these local files does not fetch external references or send design data to a model.

### Attached package report

Consumers that combine a snapshot package with authored decisions must keep the source-only package intact. The derived report format is `dfc-bridge-attached-package-manifest`, `schemaVersion: 1`; it is not another authored contract or evidence of a live Figma connection. This describes the report contract, not availability in a released consumer.

- `snapshotPackage`: the unchanged version-1 snapshot-only package.
- `attachment`: the canonical association inspection report, including its status and limitations.
- `authoredContract`: the complete validated contract only for `linked`, `partial` or `unverified`; `null` for `missing`, `stale` or `invalid`. Keep the attachment's qualification visible next to these decisions.
- `coverage`: `canonicalBridge` is `provided-schema-validated` or `not-attached`. `sharedStateGraph` (authored `interaction.stateMachines`) and `dataBindings` (authored `data.displays`) use `provided-authored`, `declared-empty`, `not-provided` or `not-attached`. Presence or an empty list is not completeness or approval. `content`, `runtime` and `ownerApproval` remain `not-checked`.
- `requiredDecisions`: retain unresolved source-only decisions and exact authored question IDs/pointers and statuses. An authored answered status or decision link is not independently verified approval; preserve the full question in `authoredContract` and keep `decisionVerified: false` on question references.
- `handoffReady: false` and `readinessClaim: none` remain mandatory. Bound the whole derived report to 2 MiB; reject oversize output rather than dropping questions or source evidence.

After reading the report, inspect its attachment status before using any authored decisions. Re-capture and re-bind after source changes; saved-file equality cannot establish that native styles, variables or the current document are unchanged.

## Explicit unknowns: no untracked blind spots

Actoglyph does **not** promise that every decision is already known. It promises that no relevant unknown is untracked.

`unknown`, `unsupported`, `TBD`, and equivalent states are valid only as an `openQuestions[]` record with:

- a stable id and precise scope;
- the question or unsupported capability;
- an accountable owner;
- blocking status;
- due date or named review gate;
- safe fallback while unresolved;
- current status and decision link when resolved.

If the fallback would be unsafe, inaccessible, misleading, or destructive, the question is blocking and the affected scope cannot pass its gate. A question that exists only in speech, chat, a detached task, or someone's memory is an Actoglyph blind spot.

## Target capability and performance profile

The contract must not assume every target has the same codecs, input, layout primitives, memory, network, or power. `capabilities.profiles[]` declares the target/runtime, essential experience that must survive degradation, supported and unsupported capabilities, and a tested fallback for each unsupported requirement.

For media/assets, declare intrinsic dimensions, acceptable formats and quality, art direction/crop safe area, loading priority, poster/preview, and preload versus lazy behavior. For data, declare expected/maximum volume and the pagination, streaming, or virtualization threshold. Cover low bandwidth, offline, data-saver, low-power, reduced-motion, and missing-API conditions where applicable.

Design owns the declaration of essential content, media, sequence, and task outcome. Implementation owns measurable performance budgets, delivery strategy, instrumentation, and evidence. A capability or budget that is not yet known becomes an owned open question with a safe fallback; it is not inferred from the prettiest design frame.

## Source precedence and inheritance

Use one owner for each fact:

1. target-platform safety, security, privacy, and native semantics constrain all other sources;
2. approved product/content decisions define meaning;
3. the structured Actoglyph contract defines intent not expressible by the source tool;
4. Figma/source metadata defines authored structure, components, geometry, and styling;
5. pinned component/system contracts supply inherited behavior;
6. an explicit approved exception/deviation records any remaining difference.

Do not copy a component state machine onto every instance. Reference the pinned template, then declare only instance-specific content, overrides, and context.

### Pin an inherited template contract

Before reusing behavior, obtain the full canonical contract that owns it and choose its exact JSON pointer. A matching `templateKey`, native `sourceComponentId`, layer name or checksum alone does not approve inheritance. The consuming element records the explicit reference at `identity.elements[].template.contractRef`: `sha256` binds canonical JSON, `contractRevision` preserves the source's authored revision, and `pointer` selects a value inside `/bridge`. No URL or automatic download is part of this reference.

Use the [source contract](../validator/examples/template-source-contract.valid.json) and [consumer contract](../validator/examples/template-consumer-contract.valid.json) as one synthetic example. The consumer's `contact` template points to `/bridge/interaction/stateMachines/0` in the supplied source contract. From a matching pinned methodology checkout, inspect the two complete local files:

```js
import { readFile } from 'node:fs/promises';
import { inspectContractReference } from './validator/contract-association.mjs';
const consumer = await readFile('validator/examples/template-consumer-contract.valid.json', 'utf8');
const source = await readFile('validator/examples/template-source-contract.valid.json', 'utf8');
const report = inspectContractReference(
  consumer, '/bridge/identity/elements/2/template/contractRef', source
);
console.log(report);
```

Check `status`, both revisions, the exact pointer, preserved value and declared owners. `pinned` means the supplied bytes and revision match the authored reference; it does not verify owner identity, intended applicability, native source nodes, implementation or runtime. Unknown extension meaning remains `unverified`; absent inputs or targets are `missing`; changed digest/revision is `stale`; invalid schema/pointers are rejected. Nested references are not followed. The helper is read-only, bounded to 2 MiB, and never resolves remote sources.

To author a new pin, call `createContractReference(source, pointer)` from the same module and insert its result only into the chosen element's existing template. Create a new **consumer** lifecycle contract revision, preserve identities/requirements/questions, and rebind any snapshot association. Keep the previous files. Existing contracts without `contractRef` require no migration; do not infer or add a pin automatically. This documented optional extension retains `contractVersion: 0.2.0`; older consumers must preserve and report its unsupported meaning, not treat it as a verified behavior contract. Use a checkout containing this schema/helper when inspecting it.

A snapshot association reports `inherited-contracts-unresolved` and remains Partial when a pin exists: that operation has not received the pinned source contract. Inspecting the pin separately does not erase that evidence or establish readiness. Next, review the inherited meaning, local overrides, scope and unresolved questions with the responsible owner. This source-helper procedure is not a released plugin workflow or a release claim.

## Validation

A contract validator should check:

- schema and pinned version fields;
- unique `bridgeKey`, design-instance, requirement, question, exception, and deviation ids in scope;
- valid references between identities, trees, displays, transformations, reactions, motion, accessibility, and tests;
- source nodes and contexts exist;
- runtime record mappings are not positional fixture indexes;
- same-tree parity unless an applicable transformation covers the difference;
- capability profiles include asset/media, data-volume, degradation, unsupported-feature fallback, and owned budgets as applicable;
- state-machine reachability and action targets;
- required data states and accessibility profile;
- open questions contain owner, scope, blocking status, review point, and fallback;
- temporary exceptions/deviations have review/expiry dates and evidence.

A valid JSON document is not automatically a valid product contract. Deterministic schema checks, design-source checks, and manual semantic review are complementary.

## Compatibility before 1.0

- Producers must emit an explicit `contractVersion`.
- Consumers must reject unsupported major shapes and report unknown fields without silently discarding required meaning.
- Additive extension fields should remain namespaced and documented.
- Migrations must preserve stable identities and requirement links.
- A contract revision is immutable once accepted for an implementation/QA run; changes create a new revision.

See [Data and visualization](20-data-and-visualization.md), [Responsive breakpoints](03-responsive-breakpoints.md), [State machines and reactions](22-state-machines-and-reactions.md), [Motion and long scroll](21-motion-and-scroll.md), [Accessibility profile](23-accessibility-profile.md), and [Delivery lifecycle](24-delivery-lifecycle.md).
