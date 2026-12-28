---
name: generate-region-layout
description: Convert a facility record, versioned grid selection, or local Cartesian/small-area EPSG:4326 rectangle plus placement and numbering rules into a deterministic, validated region layout. Use when Codex needs to create or inspect facility grids, turn row/column ranges into rotated boundaries, or plan, preview, generate, compare, and audit repeated spatial placements such as warehouse racks, bulk locations, parking bays, booths, or work cells.
---

# Generate Region Layout

Turn layout intent into a deterministic geometry request, invoke the available layout engine, and reject results that violate spatial invariants.

## Requirements

Requires Node.js 20+. Pure local generation requires a compatible `@geoverse/layout-engine`; standalone HTML export additionally requires `@geoverse/layout-mcp-app`. Agent tool calls require the GeoVerse MCP server to be configured in the Host, and embedded cards require an MCP Apps capable Host. Read [references/runtime-compatibility.json](references/runtime-compatibility.json) for supported versions; do not use an unpinned `latest` dependency at runtime.

When configuring or repairing an Agent installation, keep exactly one installed `generate-region-layout` directory, configure the MCP server with the tested package version, start a new Agent session, and verify the `geoverse_*` tool namespace before planning. Run `node scripts/check-agent-installation.mjs [--skills-root <directory>]` to reject missing, duplicate, or stale installations. Run `node scripts/check-runtime.mjs [--engine-root <workspace>]` before using local fallback scripts or exporting HTML.

## Workflow

1. Collect the boundary, placement rules, exclusions, numbering rules, and output needs.
2. Read [references/layout-contract.md](references/layout-contract.md) when building or interpreting a request.
   Read [references/mvp-capabilities.md](references/mvp-capabilities.md) before using the local engine.
   Read [references/facility-grid.md](references/facility-grid.md) when input contains facility data, grid ranges, or grid identifiers.
   Read [references/usage-and-examples.md](references/usage-and-examples.md) when connecting GeoVerse or legacy WISE configuration, choosing MCP versus CLI, or exporting an offline preview.
   Read [references/runtime-compatibility.json](references/runtime-compatibility.json) when installing, upgrading, diagnosing, or exporting through local packages.
   Read [references/validation-prompts-zh.md](references/validation-prompts-zh.md) when the user asks for reproducible validation prompts or failure-contract checks.
3. Normalize all dimensions to one explicit unit. Never infer feet versus meters from numeric size alone.
   For facility input, create the Grid Manifest before constructing a layout boundary. Never use `pointCenter` as the footprint or grid origin.
4. Validate the request with `node scripts/validate-layout-request.mjs <request.json>`.
   Start from `references/sample-request.json` when no request file exists.
5. If validation reports errors, fix the request or ask only for information that changes the geometry materially.
6. For a Facility plus corner-cell selection, prefer `geoverse_region_plan_preview` and `geoverse_region_plan_generate`. When the user asks to see the result, call `geoverse_region_plan_visualize` directly; it generates the same deterministic plan, attaches the MCP App, and returns map and offline HTML resource URIs. Use `geoverse_facility_grid_selection` when only the manifest and selected boundary/statistics are needed. Grid `(0,0)` is the rotated-local top-left; rows grow downward along `-uAxis`, columns rightward along `+vAxis`. Corner cells are inclusive; `[0,150]` through `[150,250]` normalizes to rows `[0,151)` and columns `[150,251)`.
   For an already-built Layout Request, prefer `geoverse_layout_generate`; use `geoverse_layout_preview` first when orientation is `auto`, constraints conflict, or the full output may be large. Follow `page.nextOffset` with `geoverse_layout_get_features`; read the complete result resource only when full GeoJSON is required.
   Confirm that visualization metadata points to `ui://geoverse/region-plan-map-v2.html`. If the host does not render MCP Apps, read `htmlResourceUri` for a self-contained preview or use the export CLI below. Do not ask the user to start the legacy HTTP Viewer merely to inspect a session result.
7. If MCP is unavailable, run `node scripts/generate-region-plan.mjs references/sample-region-plan.json --facility-file <workspace>/packages/layout-mcp-app/assets/sample-facilities.json --facility DEMO_F1 --preview --summary`, then repeat without `--preview` to generate.
   For an already-built Layout Request, run `node scripts/generate-layout.mjs --preview <request.json>` and then `node scripts/generate-layout.mjs <request.json>` against the local engine.
   Resolve the engine in this strict order: explicit `--engine-root`, `GEOVERSE_LAYOUT_ROOT`, an installed package, then the nearest GeoVerse workspace. An invalid explicit path fails instead of falling back. Legacy WISE workspaces are not loaded implicitly. The scripts fail with `GEOVERSE_LAYOUT_ENGINE_NOT_FOUND` or a version-specific error instead of selecting an ambiguous runtime.
   For facility/grid input, prefer `geoverse_facility_grid_preview` and `geoverse_facility_grid_cells`. If MCP is unavailable, run `node scripts/generate-facility-grid.mjs <facility.json> --facility <id> [--range r1,r2,c1,c2]` first. For a no-service visual artifact, run `node scripts/export-region-plan.mjs <region-plan.json> --facility-file <facility.json> --facility <id> --output-dir <artifact-dir>` after building the MCP package.
   Attach the normalized footprint as `facilityConstraint.geometry` when placements must stay inside the facility, and report `rejectedByFacility` separately from non-area exclusions.
8. If neither MCP nor the local engine supports the requested capability, produce the validated request and state the unsupported capability. Do not fabricate coordinates.
9. Validate every generated result against [references/quality-gates.md](references/quality-gates.md).
10. Return the selected layout, summary, warnings, rejected-candidate reasons, algorithm version, and deterministic request digest.

## Defaults

Apply defaults only when they are domain-neutral:

- Use `containment: "full"` so every generated item is inside the usable boundary.
- Treat any intersection with an exclusion zone as rejected unless the request explicitly supplies an overlap tolerance.
- Use stable row-major output ordering after the requested row and column directions are applied.
- Set `overflowPolicy: "reject"`; never silently truncate requested capacity.
- Evaluate both axis orientations for `orientation: "auto"` and select by the declared objective.
- Keep geometry generation deterministic. A repeated request with the same engine version must return the same digest and layout.
- Persist `gridVersion` with every grid selection. Reject a selection when its version does not match the manifest.

Do not invent warehouse-specific defaults such as rack depth, aisle width, pallet capacity, or B2B spacing. Require a preset name with a version or explicit values.

## Execution Choice

- Use the bundled validator for request shaping and offline checks.
- Use a pure layout-engine library for application code and tests.
- Use `@geoverse/layout-mcp-app` as the read-only adapter: stdio for local Codex sessions and Streamable HTTP for compatible remote hosts. Keep layout math in the pure engine.
- Pin the MCP App version in Agent configuration. Upgrade the tested version and compatibility range through release review and CI rather than resolving `latest` during each invocation.
- Prefer the versioned zero-CDN MCP App card. Use its single-file HTML export as the no-host fallback; the legacy HTTP Viewer is developer-only compatibility tooling.
- Keep persistence outside generation. Saving locations is a separate, explicitly authorized operation.

## Output Discipline

For large results, return a concise summary plus an artifact or paged resource reference instead of inserting thousands of features into conversation context. Include counts for generated, excluded, rejected, and overflow items. When visualization is requested, report the map resource URI and layer counts separately from the paged tool result.


