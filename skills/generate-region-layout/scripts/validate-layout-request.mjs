#!/usr/bin/env node

import fs from "node:fs";

const inputPath = process.argv[2];
if (!inputPath) {
  console.error("Usage: node validate-layout-request.mjs <request.json>");
  process.exit(2);
}

const errors = [];
const warnings = [];
const error = (path, code, message) => errors.push({ path, code, message });
const warning = (path, code, message) => warnings.push({ path, code, message });
const finite = (value) => typeof value === "number" && Number.isFinite(value);
const positive = (value) => finite(value) && value > 0;
const nonNegative = (value) => finite(value) && value >= 0;

let request;
try {
  request = JSON.parse(fs.readFileSync(inputPath, "utf8"));
} catch (cause) {
  console.error(JSON.stringify({ valid: false, errors: [{ path: "$", code: "INVALID_JSON", message: cause.message }], warnings: [] }, null, 2));
  process.exit(1);
}

function polygon(value, path) {
  if (!value || value.type !== "Polygon" || !Array.isArray(value.coordinates)) {
    error(path, "INVALID_POLYGON", "Expected a GeoJSON Polygon.");
    return;
  }
  const ring = value.coordinates[0];
  if (!Array.isArray(ring) || ring.length < 5) {
    error(`${path}.coordinates[0]`, "RING_TOO_SHORT", "A rectangle needs four vertices plus the closing vertex.");
    return;
  }
  ring.forEach((point, index) => {
    if (!Array.isArray(point) || point.length < 2 || !finite(point[0]) || !finite(point[1])) {
      error(`${path}.coordinates[0][${index}]`, "INVALID_COORDINATE", "Expected a finite [x, y] coordinate.");
    }
  });
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (Array.isArray(first) && Array.isArray(last) && (first[0] !== last[0] || first[1] !== last[1])) {
    error(`${path}.coordinates[0]`, "RING_NOT_CLOSED", "Repeat the first coordinate as the last coordinate.");
  }
  if (ring.length !== 5) warning(path, "NON_RECTANGULAR_VERTEX_COUNT", "Autonomous rectangle layout should receive exactly four unique corners.");
}

function polygonal(value, path) {
  if (!value || !["Polygon", "MultiPolygon"].includes(value.type) || !Array.isArray(value.coordinates)) {
    error(path, "INVALID_POLYGONAL_GEOMETRY", "Expected a GeoJSON Polygon or MultiPolygon.");
    return;
  }
  const polygons = value.type === "Polygon" ? [value.coordinates] : value.coordinates;
  if (polygons.length === 0) error(`${path}.coordinates`, "EMPTY_GEOMETRY", "At least one polygon is required.");
  polygons.forEach((polygonCoordinates, polygonIndex) => {
    if (!Array.isArray(polygonCoordinates) || polygonCoordinates.length === 0) {
      error(`${path}.coordinates[${polygonIndex}]`, "EMPTY_POLYGON", "Each polygon needs an outer ring.");
      return;
    }
    polygonCoordinates.forEach((ring, ringIndex) => {
      const ringPath = `${path}.coordinates[${polygonIndex}][${ringIndex}]`;
      if (!Array.isArray(ring) || ring.length < 4) {
        error(ringPath, "RING_TOO_SHORT", "A ring needs at least three vertices plus closure.");
        return;
      }
      ring.forEach((point, pointIndex) => {
        if (!Array.isArray(point) || point.length < 2 || !finite(point[0]) || !finite(point[1])) {
          error(`${ringPath}[${pointIndex}]`, "INVALID_COORDINATE", "Expected a finite [x, y] coordinate.");
        }
      });
      const first = ring[0];
      const last = ring.at(-1);
      if (Array.isArray(first) && Array.isArray(last) && (first[0] !== last[0] || first[1] !== last[1])) {
        error(ringPath, "RING_NOT_CLOSED", "Repeat the first coordinate as the last coordinate.");
      }
    });
  });
}

if (request.schemaVersion !== "1.0") error("schemaVersion", "UNSUPPORTED_VERSION", "Expected schemaVersion 1.0.");
if (!["EPSG:4326", "LOCAL_CARTESIAN"].includes(request.coordinateSystem)) error("coordinateSystem", "UNSUPPORTED_CRS", "Use EPSG:4326 or LOCAL_CARTESIAN.");
if (!["m", "ft"].includes(request.unit)) error("unit", "UNSUPPORTED_UNIT", "Use m or ft.");

polygon(request.boundary, "boundary");
if (request.exclusions !== undefined && !Array.isArray(request.exclusions)) {
  error("exclusions", "INVALID_EXCLUSIONS", "Expected an array of GeoJSON Polygons.");
} else {
  (request.exclusions || []).forEach((value, index) => polygon(value, `exclusions[${index}]`));
}
if (request.facilityConstraint !== undefined) {
  if (!request.facilityConstraint || typeof request.facilityConstraint !== "object") {
    error("facilityConstraint", "INVALID_FACILITY_CONSTRAINT", "Expected an object.");
  } else {
    if (request.facilityConstraint.containment !== "full") {
      error("facilityConstraint.containment", "UNSUPPORTED_FACILITY_CONTAINMENT", "Use full.");
    }
    polygonal(request.facilityConstraint.geometry, "facilityConstraint.geometry");
  }
}

if (!request.item || !positive(request.item.width)) error("item.width", "INVALID_DIMENSION", "Item width must be greater than zero.");
if (!request.item || !positive(request.item.depth)) error("item.depth", "INVALID_DIMENSION", "Item depth must be greater than zero.");

const layout = request.layout || {};
if (!["axis_0", "axis_90", "bearing", "auto"].includes(layout.orientation)) error("layout.orientation", "INVALID_ORIENTATION", "Use axis_0, axis_90, bearing, or auto.");
if (layout.orientation === "bearing" && !finite(layout.bearingDegrees)) error("layout.bearingDegrees", "MISSING_BEARING", "A bearing orientation requires bearingDegrees.");
if (typeof layout.rowPattern !== "string" || layout.rowPattern.length === 0) error("layout.rowPattern", "INVALID_ROW_PATTERN", "Use single, back_to_back, or a named versioned preset.");
if (!["item", "aisle"].includes(layout.startWith)) error("layout.startWith", "INVALID_START_MODE", "Use item or aisle.");
if (!["forward", "reverse"].includes(layout.rowDirection)) error("layout.rowDirection", "INVALID_DIRECTION", "Use forward or reverse.");
if (!["forward", "reverse"].includes(layout.columnDirection)) error("layout.columnDirection", "INVALID_DIRECTION", "Use forward or reverse.");

const spacing = request.spacing || {};
for (const field of ["aisleWidth", "backSpacing", "itemGap"]) {
  if (!nonNegative(spacing[field])) error(`spacing.${field}`, "INVALID_SPACING", `${field} must be zero or greater.`);
}
for (const side of ["top", "right", "bottom", "left"]) {
  if (!spacing.edge || !nonNegative(spacing.edge[side])) error(`spacing.edge.${side}`, "INVALID_EDGE_CLEARANCE", `${side} clearance must be zero or greater.`);
}

const numbering = request.numbering || {};
if (!["row", "aisle"].includes(numbering.mode)) error("numbering.mode", "INVALID_NUMBERING_MODE", "Use row or aisle.");
if (!Number.isInteger(numbering.startRow)) error("numbering.startRow", "INVALID_NUMBER", "startRow must be an integer.");
if (!Number.isInteger(numbering.startColumn)) error("numbering.startColumn", "INVALID_NUMBER", "startColumn must be an integer.");
if (!Number.isInteger(numbering.digits) || numbering.digits < 1 || numbering.digits > 12) error("numbering.digits", "INVALID_DIGITS", "digits must be an integer from 1 through 12.");
if (!Number.isInteger(numbering.columnStep) || numbering.columnStep === 0) error("numbering.columnStep", "INVALID_STEP", "columnStep must be a non-zero integer.");

const constraints = request.constraints || {};
if (!["full", "centroid", "overlap_ratio"].includes(constraints.containment)) error("constraints.containment", "INVALID_CONTAINMENT", "Use full, centroid, or overlap_ratio.");
if (!["no_intersection", "allow_touch", "overlap_ratio"].includes(constraints.exclusionPolicy)) error("constraints.exclusionPolicy", "INVALID_EXCLUSION_POLICY", "Use no_intersection, allow_touch, or overlap_ratio.");
if (!nonNegative(constraints.minimumClearance)) error("constraints.minimumClearance", "INVALID_CLEARANCE", "minimumClearance must be zero or greater.");
if (!Number.isInteger(constraints.maxItems) || constraints.maxItems < 1) error("constraints.maxItems", "INVALID_LIMIT", "maxItems must be a positive integer.");
if (!["reject", "truncate", "report"].includes(constraints.overflowPolicy)) error("constraints.overflowPolicy", "INVALID_OVERFLOW_POLICY", "Use reject, truncate, or report.");
if (!positive(constraints.tolerance)) error("constraints.tolerance", "INVALID_TOLERANCE", "tolerance must be greater than zero.");

if (layout.orientation === "auto") {
  const objective = request.objective || {};
  if (!["maximize_count", "maximize_utilization", "minimize_aisle_length"].includes(objective.primary)) error("objective.primary", "MISSING_OBJECTIVE", "Auto orientation requires a supported primary objective.");
  if (!Array.isArray(objective.tieBreakers) || objective.tieBreakers.length === 0) error("objective.tieBreakers", "MISSING_TIE_BREAKER", "Auto orientation requires a deterministic tie-breaker.");
}

if (request.coordinateSystem === "EPSG:4326") warning("boundary", "LOCAL_PROJECTION_APPLIED", "The local engine projects longitude/latitude before layout; keep the region within its documented 50 km limit.");
if (constraints.overflowPolicy === "truncate") warning("constraints.overflowPolicy", "TRUNCATION_REQUIRES_REPORT", "Return overflow count and truncation reason; never truncate silently.");

const result = {
  valid: errors.length === 0,
  errors,
  warnings,
  summary: {
    schemaVersion: request.schemaVersion,
    coordinateSystem: request.coordinateSystem,
    unit: request.unit,
    exclusionCount: Array.isArray(request.exclusions) ? request.exclusions.length : 0,
    facilityConstraint: request.facilityConstraint !== undefined,
    orientation: layout.orientation,
    rowPattern: layout.rowPattern,
    maxItems: constraints.maxItems
  }
};

console.log(JSON.stringify(result, null, 2));
process.exit(result.valid ? 0 : 1);

