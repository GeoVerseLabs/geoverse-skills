import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  loadLayoutEngine,
  resolveGeoVersePackage,
  resolveLayoutEngine,
  satisfiesVersionRange
} from "../scripts/resolve-layout-engine.mjs";

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const installationChecker = path.join(skillRoot, "scripts", "check-agent-installation.mjs");
const compatibility = JSON.parse(fs.readFileSync(path.join(skillRoot, "references", "runtime-compatibility.json"), "utf8"));

function createEngineWorkspace(root, version = "0.7.1") {
  const packageRoot = path.join(root, "packages", "layout-engine");
  fs.mkdirSync(path.join(packageRoot, "src"), { recursive: true });
  fs.writeFileSync(path.join(packageRoot, "package.json"), JSON.stringify({
    name: "@geoverse/layout-engine",
    version,
    type: "module",
    exports: "./src/index.mjs"
  }));
  fs.writeFileSync(path.join(packageRoot, "src", "index.mjs"), `export const ENGINE_VERSION = ${JSON.stringify(version)};\n`);
  return packageRoot;
}

function createInstalledEngine(root, version = "0.7.1") {
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "runtime-fixture", private: true }));
  const packageRoot = path.join(root, "node_modules", "@geoverse", "layout-engine");
  fs.mkdirSync(path.join(packageRoot, "src"), { recursive: true });
  fs.writeFileSync(path.join(packageRoot, "package.json"), JSON.stringify({
    name: "@geoverse/layout-engine",
    version,
    type: "module",
    exports: "./src/index.mjs"
  }));
  fs.writeFileSync(path.join(packageRoot, "src", "index.mjs"), `export const ENGINE_VERSION = ${JSON.stringify(version)};\n`);
}

function withTempDirectory(callback) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "geoverse-skill-runtime-"));
  try {
    const result = callback(root);
    if (result && typeof result.then === "function") {
      return result.finally(() => fs.rmSync(root, { recursive: true, force: true }));
    }
    fs.rmSync(root, { recursive: true, force: true });
    return result;
  } catch (error) {
    fs.rmSync(root, { recursive: true, force: true });
    throw error;
  }
}

function createInstalledSkill(skillsRoot, directoryName, version = compatibility.skill.version) {
  const directory = path.join(skillsRoot, directoryName);
  fs.mkdirSync(path.join(directory, "references"), { recursive: true });
  fs.writeFileSync(path.join(directory, "SKILL.md"), "---\nname: generate-region-layout\ndescription: fixture\n---\n");
  fs.writeFileSync(path.join(directory, "references", "runtime-compatibility.json"), JSON.stringify({ skill: { version } }));
}

function runInstallationChecker(skillsRoot) {
  return spawnSync(process.execPath, [installationChecker, "--skills-root", skillsRoot], { encoding: "utf8" });
}

test("explicit engine root wins over an installed package", { concurrency: false }, () => {
  withTempDirectory((root) => {
    const installedRoot = path.join(root, "consumer");
    const explicitRoot = path.join(root, "workspace");
    fs.mkdirSync(installedRoot, { recursive: true });
    createInstalledEngine(installedRoot);
    createEngineWorkspace(explicitRoot);
    const previous = process.cwd();
    try {
      process.chdir(installedRoot);
      const resolved = resolveLayoutEngine({ engineRoot: explicitRoot });
      assert.equal(resolved.source, "explicit");
      assert.match(resolved.entry, /workspace[\\/]packages[\\/]layout-engine/);
    } finally {
      process.chdir(previous);
    }
  });
});

test("an invalid explicit root fails instead of falling back", { concurrency: false }, () => {
  withTempDirectory((root) => {
    const consumer = path.join(root, "consumer");
    const missing = path.join(root, "missing");
    fs.mkdirSync(consumer, { recursive: true });
    fs.mkdirSync(missing, { recursive: true });
    createInstalledEngine(consumer);
    const previous = process.cwd();
    try {
      process.chdir(consumer);
      assert.throws(
        () => resolveLayoutEngine({ engineRoot: missing }),
        (error) => error.code === "GEOVERSE_LAYOUT_ENGINE_NOT_FOUND" && error.details.source === "--engine-root"
      );
    } finally {
      process.chdir(previous);
    }
  });
});

test("legacy WISE workspaces are not an implicit engine fallback", () => {
  withTempDirectory((root) => {
    const legacyEntry = path.join(root, "wise", "packages", "layout-engine", "src", "index.mjs");
    fs.mkdirSync(path.dirname(legacyEntry), { recursive: true });
    fs.writeFileSync(legacyEntry, "export const ENGINE_VERSION = '0.7.1';\n");
    assert.throws(
      () => resolveLayoutEngine({ engineRoot: root }),
      (error) => error.code === "GEOVERSE_LAYOUT_ENGINE_NOT_FOUND"
    );
  });
});

test("unsupported engine versions fail before generation", async () => {
  await withTempDirectory(async (root) => {
    createEngineWorkspace(root, "0.8.0");
    await assert.rejects(
      () => loadLayoutEngine({ engineRoot: root }),
      (error) => error.code === "ENGINE_VERSION_UNSUPPORTED"
    );
  });
});

test("MCP App resolves as a sibling of the selected engine", () => {
  withTempDirectory((root) => {
    const engineRoot = createEngineWorkspace(root);
    const appRoot = path.join(root, "packages", "layout-mcp-app");
    fs.mkdirSync(path.join(appRoot, "dist"), { recursive: true });
    fs.writeFileSync(path.join(appRoot, "package.json"), JSON.stringify({
      name: "@geoverse/layout-mcp-app",
      version: "0.6.0"
    }));
    fs.writeFileSync(path.join(appRoot, "dist", "widget.js"), "export const REGION_PLAN_UI_URI = 'ui://geoverse/region-plan-map-v2.html';\n");
    const resolved = resolveGeoVersePackage(
      path.join(engineRoot, "src", "index.mjs"),
      "layout-mcp-app",
      path.join("dist", "widget.js")
    );
    assert.equal(resolved.version, "0.6.0");
    assert.equal(resolved.source, "workspace");
  });
});

test("supported semantic version ranges are deterministic", () => {
  assert.equal(satisfiesVersionRange("0.7.1", ">=0.7.1 <0.8.0"), true);
  assert.equal(satisfiesVersionRange("0.7.9", ">=0.7.1 <0.8.0"), true);
  assert.equal(satisfiesVersionRange("0.8.0", ">=0.7.1 <0.8.0"), false);
});

test("Agent installation check accepts one matching Skill", () => {
  withTempDirectory((root) => {
    createInstalledSkill(root, "generate-region-layout");
    const result = runInstallationChecker(root);
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.success, true);
    assert.equal(report.version, compatibility.skill.version);
    assert.equal(report.duplicateCount, 0);
  });
});

test("Agent installation check rejects duplicate Skill names", () => {
  withTempDirectory((root) => {
    createInstalledSkill(root, "generate-region-layout");
    createInstalledSkill(root, "generate-region-layout-backup");
    const result = runInstallationChecker(root);
    assert.equal(result.status, 1);
    const report = JSON.parse(result.stderr);
    assert.equal(report.code, "DUPLICATE_SKILL_INSTALLATION");
    assert.equal(report.installations.length, 2);
  });
});
