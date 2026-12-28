# Facility Grid Workflow

Use this workflow when the user supplies a facility record, `facility.json`, grid indices, or legacy `tlr/tlc/brr/brc` instead of a direct rectangular boundary.

## Supported local flow

1. Select a facility by `id` or `facilityId`.
2. Treat `facility.latlng` as geometry truth. Treat `pointCenter` as display metadata only.
3. Normalize Polygon/MultiPolygon and compute `geometryDigest`.
4. Create a 3 ft Grid Manifest by default. The engine projects first, applies same-unit padding, then outward-snaps to full cells.
5. Use the WISE-compatible rotated-local top-left index origin: `(0,0)` is at `maxU + minV`, rows grow downward along `-uAxis`, and columns grow rightward along `+vAxis`. Core ranges are half-open; WISE corner-cell input (`topLeft/bottomRight` or `tlr/tlc/brr/brc`) is inclusive at both endpoints.
6. Convert core ranges with `selectionToBoundary()`, or inclusive WISE corner cells with `legacySelectionToBoundary()`.
7. Use that boundary in the regular layout request and attach `facilityConstraint` when the final placements must remain inside the irregular footprint.

Run a manifest preview:

```powershell
node scripts/generate-facility-grid.mjs <wise-root>/data/facility.json --facility DEMO_F1
```

Generate a selection and a bounded cell sample:

```powershell
node scripts/generate-facility-grid.mjs <wise-root>/data/facility.json --facility DEMO_F1 --range 143,163,182,222
node scripts/generate-facility-grid.mjs <wise-root>/data/facility.json --facility DEMO_F1 --range 143,145,182,185 --cells
```

## Invariants

- Never add feet/meters directly to longitude/latitude.
- Require `coverageValid=true` before using a manifest.
- Treat `gridVersion` as part of every persisted selection.
- Reject stale versions, empty ranges, out-of-bounds ranges, and excessive cell output.
- Do not return an entire 25k–125k cell grid; return the manifest and requested range only.
- Use the selected boundary for layout and retain the original footprint in `facilityConstraint`; verify `rejectedByFacility` separately from `rejectedByExclusion`.

## Current limitations

- Only minimum-area facility frame orientation is supported.
- The compatibility adapter accepts two actual corner cells, not abstract line boundaries. For example `[0,150]` through `[150,250]` becomes core range rows `[0,151)`, columns `[150,251)`, totaling 15,251 cells.
