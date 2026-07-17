#!/usr/bin/env node

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skillRoot = path.join(repositoryRoot, "skills", "generate-region-layout");
const compatibility = JSON.parse(fs.readFileSync(path.join(skillRoot, "references", "runtime-compatibility.json"), "utf8"));
const runtimeRoot = fs.mkdtempSync(path.join(os.tmpdir(), "geoverse-published-runtime-"));
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || runtimeRoot,
    encoding: "utf8",
    stdio: options.capture ? "pipe" : "inherit",
    shell: process.platform === "win32"
  });
  if (result.error || result.status !== 0) {
    const error = new Error(result.error?.message || `${command} ${args.join(" ")} failed with exit code ${result.status}`);
    error.stdout = result.stdout;
    error.stderr = result.stderr;
    throw error;
  }
  return result.stdout || "";
}

try {
  run(npmCommand, [
    "install",
    "--no-package-lock",
    "--no-save",
    "--ignore-scripts",
    `${compatibility.engine.package}@${compatibility.engine.tested}`,
    `${compatibility.mcpApp.package}@${compatibility.mcpApp.tested}`
  ]);

  const runtime = JSON.parse(run(process.execPath, [path.join(skillRoot, "scripts", "check-runtime.mjs")], { capture: true }));
  assert.equal(runtime.success, true);
  assert.equal(runtime.skill.version, compatibility.skill.version);
  assert.equal(runtime.engine.version, compatibility.engine.tested);
  assert.equal(runtime.engine.source, "installed");
  assert.equal(runtime.mcpApp.version, compatibility.mcpApp.tested);
  assert.equal(runtime.mcpApp.source, "installed");
  assert.equal(runtime.widget.resourceUri, compatibility.mcpApp.uiResourceUri);

  const outputDirectory = path.join(runtimeRoot, "output");
  const exported = JSON.parse(run(process.execPath, [
    path.join(skillRoot, "scripts", "export-region-plan.mjs"),
    path.join(skillRoot, "references", "alessandro-rack-region-plan.json"),
    "--facility-file",
    path.join(runtimeRoot, "node_modules", "@geoverse", "layout-mcp-app", "assets", "sample-facilities.json"),
    "--facility",
    "LT_F11",
    "--output-dir",
    outputDirectory,
    "--overwrite"
  ], { capture: true }));

  assert.equal(exported.engineVersion, compatibility.engine.tested);
  assert.equal(exported.engineSource, "installed");
  assert.equal(exported.mcpAppVersion, compatibility.mcpApp.tested);
  assert.equal(exported.widgetResourceUri, compatibility.mcpApp.uiResourceUri);
  assert.equal(exported.generatedCount, 132);

  const mapData = JSON.parse(fs.readFileSync(exported.jsonPath, "utf8"));
  assert.equal(mapData.metadata.generatedCount, 132);
  assert.equal(mapData.metadata.rejectedByFacility, 12);
  assert.equal(mapData.metadata.planningWidth, 102);
  assert.equal(mapData.metadata.planningHeight, 150);
  assert.equal(mapData.layers.placements.features.length, 132);

  const html = fs.readFileSync(exported.htmlPath, "utf8");
  assert.match(html, /GeoVerse Region Plan/);
  assert.match(html, /Cell Grid/);
  assert.match(html, /geoverse_layout_get_features/);
  assert.doesNotMatch(html, /wise_layout_get_features|ui:\/\/wise\//);

  process.stdout.write(`${JSON.stringify({
    success: true,
    skillVersion: runtime.skill.version,
    runtimeRoot,
    engineVersion: runtime.engine.version,
    mcpAppVersion: runtime.mcpApp.version,
    widgetResourceUri: runtime.widget.resourceUri,
    generatedCount: mapData.metadata.generatedCount,
    rejectedByFacility: mapData.metadata.rejectedByFacility,
    planningWidth: mapData.metadata.planningWidth,
    planningHeight: mapData.metadata.planningHeight,
    htmlBytes: fs.statSync(exported.htmlPath).size
  }, null, 2)}\n`);
} catch (error) {
  process.stderr.write(`${JSON.stringify({
    success: false,
    message: error.message,
    ...(error.stdout ? { stdout: error.stdout } : {}),
    ...(error.stderr ? { stderr: error.stderr } : {})
  }, null, 2)}\n`);
  process.exitCode = 1;
} finally {
  if (process.env.KEEP_RUNTIME_SMOKE !== "1") fs.rmSync(runtimeRoot, { recursive: true, force: true });
}
