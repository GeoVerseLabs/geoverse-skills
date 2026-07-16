# MVP Capability Matrix

Read this before invoking the local engine.

| Capability | Status | Behavior |
|---|---|---|
| Local Cartesian coordinates | Supported | Generate directly in declared `m` or `ft` units |
| EPSG:4326 | Supported with guard | Local equirectangular projection, inverse GeoJSON output, 50 km maximum distance from local origin |
| Facility selection | Supported | Select by `id` or `facilityId`; normalize Polygon/MultiPolygon and compute geometry digest |
| Facility Grid Manifest | Supported | Minimum-area frame, same-unit padding, outward snap, deterministic gridVersion |
| Grid range cells | Supported with limit | Top-left, half-open ranges; default maximum 10,000 returned cells |
| Grid selection boundary | Supported | Derive the exact rotated rectangle without refitting corner cells |
| Inclusive corner-cell selection | Supported | `topLeft/bottomRight` tuples or objects and legacy `tlr/tlc/brr/brc`; normalize inclusive endpoints to a guarded half-open range |
| Region Plan orchestration | Supported | Facility, grid, selection, exclusion selections, legacy config, preview/generate, statistics, and WISE DTO in one deterministic call |
| Region Plan map envelope | Supported | Convert one generated Region Plan into facility, coverage, selection, exclusions, and placements FeatureCollections with planning/exclusion statistics |
| Local visual review | Supported | Zero-CDN Canvas viewer loads the map envelope from HTTP, JSON import, or an MCP-style response; read-only and no business persistence |
| Grid cell relation | Supported | Classify requested cells as inside, boundary, or outside a Polygon/MultiPolygon footprint |
| Rotated rectangle | Supported | Use the input rectangle's local orthogonal axes |
| axis_0 / axis_90 | Supported | Generate one candidate |
| Explicit bearing | Supported | Normalize `bearingDegrees` modulo 180 and emit real rotated placement polygons on a conservative non-overlapping bounding-box grid |
| auto orientation | Supported | Compare axis_0 and axis_90 deterministically |
| single rows | Supported | Apply aisle between rows |
| back_to_back rows | Supported | Apply back spacing inside pairs and aisle between pairs |
| Polygon exclusions | Supported | `allow_touch` and `no_intersection` |
| Row numbering | Supported | Prefix, start values, digits, step, directions, serpentine |
| Aisle numbering | Supported | B2B sides receive odd/even-style columns |
| maxItems | Supported | Reject by default; truncate only when explicit |
| Non-rectangular boundary | Not yet supported | Fail explicitly |
| Non-zero clearance | Not yet supported | Fail explicitly |
| Facility placement containment | Supported | Optional facilityConstraint performs full containment before non-area exclusion |
| Legacy tlr/tlc/brr/brc | Supported | Two actual corner cells, inclusive at both endpoints; stale versions and out-of-bounds indices fail explicitly |
| WISE legacy request/DTO adapter | Supported | Map `toolConfig`/`numbering`; serialize generated features to legacy `latlng` records |
| WISE persistence | Out of scope | Adapter creates records but never calls a save API |

Local execution:

```powershell
node scripts/generate-layout.mjs --preview references/sample-request.json
node scripts/generate-layout.mjs references/sample-request.json
```
