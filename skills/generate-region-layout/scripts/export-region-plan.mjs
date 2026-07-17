#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  assertMcpAppCompatibility,
  extractEngineRoot,
  loadLayoutEngine,
  resolveGeoVersePackage
} from "./resolve-layout-engine.mjs";

function codedError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

const parsed = extractEngineRoot(process.argv.slice(2));
const args = parsed.args;
let inputPath;
let overwrite = false;
const options = new Map();
for (let index = 0; index < args.length; index += 1) {
  const argument = args[index];
  if (argument === "--overwrite") {
    overwrite = true;
    continue;
  }
  if (!argument.startsWith("--")) {
    if (!inputPath) inputPath = argument;
    else throw codedError("INVALID_ARGUMENT", `unexpected positional argument ${argument}`);
    continue;
  }
  const value = args[index + 1];
  if (!value || value.startsWith("--")) throw codedError("INVALID_ARGUMENT", `${argument} requires a value`);
  options.set(argument.slice(2), value);
  index += 1;
}

if (!inputPath || !options.get("output-dir")) {
  console.error("Usage: node export-region-plan.mjs <region-plan.json> --output-dir <directory> [--facility-file facility.json --facility id|facilityId] [--engine-root path] [--overwrite]");
  process.exit(2);
}

try {
  const runtime = await loadLayoutEngine({ engineRoot: parsed.engineRoot });
  const { entry, engine } = runtime;
  const input = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  if (!input.facility) {
    const facilityFile = options.get("facility-file");
    const selectorValue = options.get("facility") ?? input.facilitySelector;
    if (!facilityFile || selectorValue === undefined) {
      throw codedError("FACILITY_REQUIRED", "input.facility or both --facility-file and --facility are required");
    }
    const records = JSON.parse(fs.readFileSync(facilityFile, "utf8"));
    const selector = /^\d+$/.test(String(selectorValue)) ? Number(selectorValue) : selectorValue;
    input.facility = engine.selectFacility(records, selector);
  }
  delete input.facilitySelector;
  const result = engine.generateRegionPlan(input);
  const mapData = engine.regionPlanToMapData(result);
  const mcpApp = resolveGeoVersePackage(entry, "layout-mcp-app", path.join("dist", "widget.js"));
  const widget = await import(pathToFileURL(mcpApp.entry).href);
  assertMcpAppCompatibility(mcpApp.version, widget.REGION_PLAN_UI_URI);
  const { buildStandaloneRegionPlanHtml } = widget;
  const html = buildStandaloneRegionPlanHtml(mapData);
  const outputDirectory = path.resolve(options.get("output-dir"));
  fs.mkdirSync(outputDirectory, { recursive: true });
  const baseName = result.layout.requestDigest;
  const htmlPath = path.join(outputDirectory, `${baseName}.html`);
  const jsonPath = path.join(outputDirectory, `${baseName}.json`);
  for (const outputPath of [htmlPath, jsonPath]) {
    if (!overwrite && fs.existsSync(outputPath)) throw codedError("OUTPUT_EXISTS", `${outputPath} already exists; pass --overwrite to replace it`);
  }
  fs.writeFileSync(htmlPath, html, "utf8");
  fs.writeFileSync(jsonPath, `${JSON.stringify(mapData, null, 2)}\n`, "utf8");
  process.stdout.write(`${JSON.stringify({
    success: true,
    requestDigest: result.layout.requestDigest,
    gridVersion: result.manifest.gridVersion,
    engineVersion: runtime.version,
    engineSource: runtime.source,
    mcpAppVersion: mcpApp.version,
    widgetResourceUri: widget.REGION_PLAN_UI_URI,
    generatedCount: result.statistics.generatedCount,
    htmlPath,
    jsonPath,
    htmlBytes: Buffer.byteLength(html, "utf8")
  }, null, 2)}\n`);
} catch (error) {
  process.stderr.write(`${JSON.stringify({ success: false, code: error.code || "REGION_PLAN_EXPORT_FAILED", message: error.message }, null, 2)}\n`);
  process.exit(1);
}



