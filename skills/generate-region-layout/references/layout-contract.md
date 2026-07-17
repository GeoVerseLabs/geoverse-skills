# Layout Request Contract

## Request envelope

布局核心直接接收本次布局的矩形 `boundary`。0.6.0 支持局部轴、显式任意 bearing，并可先读取 facility record，生成版本化 Grid Manifest，再用 selection range 生成该矩形，通过可选 `facilityConstraint` 对不规则 Polygon/MultiPolygon footprint 执行 full containment。Region Plan 高层入口支持包含式 `topLeft/bottomRight` 和 legacy `tlr/tlc/brr/brc` 两个真实角格子，并在进入核心前规范化为半开范围。

Use this logical schema. The production engine should publish the equivalent JSON Schema and version it independently from the engine implementation.

| Field | Required | Meaning |
|---|---:|---|
| `schemaVersion` | yes | Contract version, initially `1.0` |
| `coordinateSystem` | yes | `EPSG:4326` or `LOCAL_CARTESIAN` |
| `unit` | yes | Linear rule unit: `m` or `ft` |
| `boundary` | yes | Closed GeoJSON Polygon representing the usable outer boundary |
| `exclusions` | no | Closed polygons that generated items must avoid |
| `item` | yes | Repeated rectangular item's `width` and `depth` |
| `layout` | yes | Orientation, row pattern, traversal, and start mode |
| `spacing` | yes | Aisle, back-to-back, inter-item, and edge clearance values |
| `numbering` | yes | Stable identity and display-number rules |
| `constraints` | yes | Containment, capacity, overflow, and tolerance rules |
| `objective` | yes for `auto` | Candidate-ranking objective |

## Boundary and exclusions

- Follow GeoJSON coordinate order: `[x, y]`; for `EPSG:4326`, this is `[longitude, latitude]`.
- Close every linear ring by repeating the first coordinate as the last coordinate.
- Accept a rotated rectangle. Do not reduce it to an axis-aligned bounding box for placement.
- Project `EPSG:4326` coordinates into a suitable local metric CRS before layout calculations, then transform results back.
- Reject invalid/self-intersecting polygons and ambiguous CRS/unit combinations.

## Placement rules

```json
{
  "item": { "width": 8.25, "depth": 3.67, "type": "rack" },
  "layout": {
    "orientation": "auto",
    "rowPattern": "back_to_back",
    "startWith": "item",
    "rowDirection": "forward",
    "columnDirection": "forward",
    "serpentine": false
  },
  "spacing": {
    "aisleWidth": 6.42,
    "backSpacing": 1,
    "itemGap": 0,
    "edge": { "top": 0.5, "right": 0.5, "bottom": 0.5, "left": 0.5 }
  }
}
```

Supported orientation values are `axis_0`, `axis_90`, `bearing`, and `auto`. A `bearing` orientation requires `bearingDegrees`.

Use `single`, `back_to_back`, or a named, versioned preset for `rowPattern`. Presets must resolve to explicit dimensions before generation.

## Numbering

```json
{
  "numbering": {
    "mode": "row",
    "prefix": "RACK-",
    "startRow": 1,
    "startColumn": 1,
    "digits": 3,
    "columnStep": 1
  }
}
```

Keep stable machine IDs separate from display numbers. Number only accepted placements, unless the request explicitly asks to preserve gaps caused by exclusions.

## Constraints and objectives

```json
{
  "constraints": {
    "containment": "full",
    "exclusionPolicy": "no_intersection",
    "minimumClearance": 0,
    "requestedCapacity": 200,
    "maxItems": 10000,
    "overflowPolicy": "reject",
    "tolerance": 0.001
  },
  "objective": {
    "primary": "maximize_count",
    "tieBreakers": ["minimize_unused_area", "minimize_aisle_length", "axis_0"]
  }
}
```

Require deterministic tie-breakers. Do not let iteration order select a candidate implicitly.

## Result envelope

Return:

- `requestDigest` and `engineVersion`
- `selectedCandidate` and ranked alternative summaries
- GeoJSON `FeatureCollection` or an artifact/resource reference
- stable `featureId`, row, column, display number, type, and source rule for each feature
- `summary`: counts, usable area, occupied area, utilization, aisle area, excluded area
- `diagnostics`: warnings, rejected placements by reason, constraint violations
- `validation`: invariant results and tolerance used

## Complete example

```json
{
  "schemaVersion": "1.0",
  "coordinateSystem": "LOCAL_CARTESIAN",
  "unit": "ft",
  "boundary": {
    "type": "Polygon",
    "coordinates": [[[0, 0], [120, 0], [120, 80], [0, 80], [0, 0]]]
  },
  "exclusions": [],
  "item": { "width": 8, "depth": 20, "type": "ground" },
  "layout": {
    "orientation": "auto",
    "rowPattern": "single",
    "startWith": "aisle",
    "rowDirection": "forward",
    "columnDirection": "forward",
    "serpentine": false
  },
  "spacing": {
    "aisleWidth": 15,
    "backSpacing": 0,
    "itemGap": 0,
    "edge": { "top": 0, "right": 0, "bottom": 0, "left": 0 }
  },
  "numbering": {
    "mode": "row",
    "prefix": "",
    "startRow": 1,
    "startColumn": 1,
    "digits": 3,
    "columnStep": 1
  },
  "constraints": {
    "containment": "full",
    "exclusionPolicy": "no_intersection",
    "minimumClearance": 0,
    "maxItems": 10000,
    "overflowPolicy": "reject",
    "tolerance": 0.001
  },
  "objective": {
    "primary": "maximize_count",
    "tieBreakers": ["axis_0"]
  }
}
```
