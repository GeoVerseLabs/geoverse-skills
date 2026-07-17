#!/usr/bin/env node

import fs from "node:fs";
import { extractEngineRoot, loadLayoutEngine } from "./resolve-layout-engine.mjs";

const parsed = extractEngineRoot(process.argv.slice(2));
const args = parsed.args;
const { engine } = await loadLayoutEngine({ engineRoot: parsed.engineRoot });
const { generateRegionPlan, previewRegionPlan, selectFacility } = engine;
let inputPath;
let preview = false;
let summaryOnly = false;
const options = new Map();
for (let index = 0; index < args.length; index += 1) {
  const argument = args[index];
  if (argument === "--preview") {
    preview = true;
    continue;
  }
  if (argument === "--summary") {
    summaryOnly = true;
    continue;
  }
  if (!argument.startsWith("--")) {
    if (!inputPath) inputPath = argument;
    else throw new RangeError(`unexpected positional argument ${argument}`);
    continue;
  }
  const value = args[index + 1];
  if (value === undefined || value.startsWith("--")) throw new RangeError(`${argument} requires a value`);
  options.set(argument.slice(2), value);
  index += 1;
}

if (!inputPath) {
  console.error("Usage: node generate-region-plan.mjs <region-plan.json> [--engine-root path] [--facility-file facility.json --facility id|facilityId] [--preview] [--summary]");
  process.exit(2);
}

function concise(result) {
  return {
    success: result.success,
    facility: {
      id: result.facility.id,
      facilityId: result.facility.facilityId,
      geometryDigest: result.facility.geometryDigest
    },
    manifest: result.manifest,
    selection: result.selection,
    exclusions: {
      explicitCount: result.exclusions.explicitCount,
      selectionCount: result.exclusions.selectionCount,
      totalCount: result.exclusions.totalCount,
      selections: result.exclusions.selections
    },
    statistics: result.statistics,
    ...(result.preview ? { preview: result.preview } : {}),
    ...(result.layout ? {
      layout: {
        engineVersion: result.layout.engineVersion,
        requestDigest: result.layout.requestDigest,
        selectedCandidate: result.layout.selectedCandidate,
        summary: result.layout.summary,
        diagnostics: result.layout.diagnostics,
        validation: result.layout.validation
      },
      wiseRecordSample: result.wiseRecords.slice(0, 10)
    } : {})
  };
}

try {
  const input = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  if (!input.facility) {
    const facilityFile = options.get("facility-file");
    const selectorValue = options.get("facility") ?? input.facilitySelector;
    if (!facilityFile || selectorValue === undefined) {
      throw new TypeError("input.facility or both --facility-file and --facility are required");
    }
    const records = JSON.parse(fs.readFileSync(facilityFile, "utf8"));
    const selector = /^\d+$/.test(String(selectorValue)) ? Number(selectorValue) : selectorValue;
    input.facility = selectFacility(records, selector);
  }
  delete input.facilitySelector;
  const result = preview ? previewRegionPlan(input) : generateRegionPlan(input);
  process.stdout.write(`${JSON.stringify(summaryOnly ? concise(result) : result, null, 2)}\n`);
} catch (error) {
  process.stderr.write(`${JSON.stringify({ success: false, code: error.code || "INVALID_REGION_PLAN", message: error.message }, null, 2)}\n`);
  process.exit(1);
}

