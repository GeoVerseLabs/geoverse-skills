#!/usr/bin/env node

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const expected = JSON.parse(fs.readFileSync(path.join(skillRoot, "references", "runtime-compatibility.json"), "utf8"));

function parseArgs(argv) {
  const args = { skillsRoot: process.env.CODEX_HOME ? path.join(process.env.CODEX_HOME, "skills") : path.join(os.homedir(), ".codex", "skills") };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--skills-root") args.skillsRoot = path.resolve(argv[++index] || "");
    else throw Object.assign(new Error(`Unknown argument: ${argv[index]}`), { code: "INVALID_ARGUMENT" });
  }
  return args;
}

function readSkillName(skillPath) {
  const text = fs.readFileSync(skillPath, "utf8");
  const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!frontmatter) return null;
  return frontmatter[1].match(/^name:\s*([^\r\n]+)$/m)?.[1]?.trim() || null;
}

function readInstalledVersion(directory) {
  const compatibilityPath = path.join(directory, "references", "runtime-compatibility.json");
  if (!fs.existsSync(compatibilityPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(compatibilityPath, "utf8")).skill?.version || null;
  } catch {
    return null;
  }
}

function fail(code, message, details = {}) {
  process.stderr.write(`${JSON.stringify({ success: false, code, message, ...details }, null, 2)}\n`);
  process.exit(1);
}

try {
  const { skillsRoot } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(skillsRoot) || !fs.statSync(skillsRoot).isDirectory()) {
    fail("SKILLS_ROOT_NOT_FOUND", `Skills root does not exist: ${skillsRoot}`, { skillsRoot });
  }

  const installations = fs.readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(skillsRoot, entry.name))
    .filter((directory) => {
      const skillPath = path.join(directory, "SKILL.md");
      return fs.existsSync(skillPath) && readSkillName(skillPath) === "generate-region-layout";
    })
    .map((directory) => ({ directory, version: readInstalledVersion(directory) }));

  if (installations.length === 0) {
    fail("SKILL_NOT_INSTALLED", "generate-region-layout is not installed", { skillsRoot, expectedVersion: expected.skill.version });
  }
  if (installations.length > 1) {
    fail("DUPLICATE_SKILL_INSTALLATION", "Multiple generate-region-layout Skills are installed", {
      skillsRoot,
      expectedVersion: expected.skill.version,
      installations
    });
  }

  const [installation] = installations;
  if (installation.version !== expected.skill.version) {
    fail("SKILL_VERSION_MISMATCH", "Installed Skill version does not match this release", {
      skillsRoot,
      expectedVersion: expected.skill.version,
      installation
    });
  }

  process.stdout.write(`${JSON.stringify({
    success: true,
    skill: "generate-region-layout",
    version: installation.version,
    directory: installation.directory,
    skillsRoot,
    duplicateCount: 0
  }, null, 2)}\n`);
} catch (error) {
  fail(error.code || "AGENT_INSTALLATION_CHECK_FAILED", error.message);
}
