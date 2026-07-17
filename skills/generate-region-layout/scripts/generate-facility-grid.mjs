#!/usr/bin/env node

import fs from "node:fs";
import { extractEngineRoot, loadLayoutEngine } from "./resolve-layout-engine.mjs";

const parsed = extractEngineRoot(process.argv.slice(2));
const args = parsed.args;
const { engine } = await loadLayoutEngine({ engineRoot: parsed.engineRoot });
const { createGridManifest, getGridCells, normalizeFacility, selectFacility, selectionToBoundary } = engine;
let inputPath;
const options = new Map();
for (let index = 0; index < args.length; index += 1) {
  const argument = args[index];
  if (!argument.startsWith("--")) {
    if (!inputPath) inputPath = argument;
    else throw new RangeError(`unexpected positional argument ${argument}`);
    continue;
  }
  if (argument === "--cells") {
    options.set("cells", true);
    continue;
  }
  const value = args[index + 1];
  if (value === undefined || value.startsWith("--")) throw new RangeError(`${argument} requires a value`);
  options.set(argument.slice(2), value);
  index += 1;
}

if (!inputPath || !options.has("facility")) {
  console.error("Usage: node generate-facility-grid.mjs <facility.json> --facility <id|facilityId> [--engine-root path] [--cell-size 3] [--padding 1.5] [--range rowStart,rowEnd,columnStart,columnEnd] [--cells] [--max-cells 10000]");
  process.exit(2);
}

function numberOption(name, fallback) {
  if (!options.has(name)) return fallback;
  const value = Number(options.get(name));
  if (!Number.isFinite(value)) throw new RangeError(`--${name} must be numeric`);
  return value;
}

try {
  const records = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  const rawSelector = options.get("facility");
  const selector = /^\d+$/.test(rawSelector) ? Number(rawSelector) : rawSelector;
  const facility = normalizeFacility(selectFacility(records, selector), { unit: options.get("unit") || "ft" });
  const cellSize = numberOption("cell-size", 3);
  const manifest = createGridManifest(facility, {
    unit: facility.unit,
    cellWidth: cellSize,
    cellHeight: cellSize,
    coveragePadding: numberOption("padding", cellSize / 2)
  });
  const output = {
    success: true,
    facility: {
      id: facility.id,
      facilityId: facility.facilityId,
      name: facility.name,
      geometryDigest: facility.geometryDigest,
      diagnostics: facility.diagnostics
    },
    manifest
  };
  if (options.has("range")) {
    const values = options.get("range").split(",").map(Number);
    if (values.length !== 4 || values.some((value) => !Number.isInteger(value))) {
      throw new RangeError("--range must contain four comma-separated integers");
    }
    const range = { rowStart: values[0], rowEnd: values[1], columnStart: values[2], columnEnd: values[3], gridVersion: manifest.gridVersion };
    output.selection = selectionToBoundary(manifest, range);
    if (options.get("cells")) output.cells = getGridCells(manifest, range, { maxCells: numberOption("max-cells", 10000) });
  }
  process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
} catch (error) {
  process.stderr.write(`${JSON.stringify({ success: false, code: error.code || "INVALID_REQUEST", message: error.message }, null, 2)}\n`);
  process.exit(1);
}

