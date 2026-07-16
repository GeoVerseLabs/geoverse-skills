#!/usr/bin/env node

import fs from "node:fs";
import { extractEngineRoot, loadLayoutEngine } from "./resolve-layout-engine.mjs";

const { args, engineRoot } = extractEngineRoot(process.argv.slice(2));
const { engine } = await loadLayoutEngine({ engineRoot });
const { generateLayout, previewLayout } = engine;
const preview = args.includes("--preview");
const inputPath = args.find((arg) => arg !== "--preview");
if (!inputPath) {
  console.error("Usage: node generate-layout.mjs [--engine-root path] [--preview] <request.json>");
  process.exit(2);
}

try {
  const request = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  const result = preview ? previewLayout(request) : generateLayout(request);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
} catch (error) {
  process.stderr.write(`${JSON.stringify({ success: false, code: error.code || "INVALID_REQUEST", message: error.message }, null, 2)}\n`);
  process.exit(1);
}

