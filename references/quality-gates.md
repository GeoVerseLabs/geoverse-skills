# Layout Quality Gates

Run these gates on every candidate and final result.

## Geometry

1. Input rings are valid, closed, and use the declared CRS.
2. Every item polygon is valid, non-empty, and has the requested dimensions within tolerance.
3. Every item satisfies the declared containment policy.
4. No item violates an exclusion or minimum-clearance zone.
5. Items do not overlap unless the selected pattern explicitly permits stacking in a non-planar dimension.
6. Rows remain parallel to the selected axis; cross rows remain perpendicular within angular tolerance.
7. Rotated boundaries are processed in local coordinates, not by axis-aligned longitude/latitude approximation.

## Rules

1. Aisle, back spacing, item gap, and edge clearances match normalized units.
2. Row and column directions match the request.
3. B2B pairing is symmetric and does not double-count aisle or back spacing.
4. Exclusion behavior is explicit: reject-on-touch, overlap ratio, or clearance buffer.
5. Capacity overflow follows `overflowPolicy`; truncation is never silent.

## Identity and determinism

1. Feature IDs and display numbers are unique.
2. Numbering is stable after deterministic ordering.
3. Repeated execution with the same normalized request and engine version produces the same digest.
4. Candidate tie-breaks are explicit and reproducible.

## Accounting

1. `generated + rejected + overflow` reconciles with attempted placements.
2. `usableArea = boundaryArea - excludedArea` under the declared union policy.
3. Occupied and aisle areas use one unit and disclose conversion.
4. Summary counts equal GeoJSON feature counts or the referenced artifact manifest.

## Performance

1. Enforce `maxItems` and geometry-complexity limits before full generation.
2. Return summary-first for large results.
3. Avoid returning thousands of features inline through MCP; use paging or an artifact/resource reference.
