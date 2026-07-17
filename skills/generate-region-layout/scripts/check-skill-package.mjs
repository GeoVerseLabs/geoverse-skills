#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skillPath = path.join(root, "SKILL.md");
const agentPath = path.join(root, "agents", "openai.yaml");
const skill = fs.readFileSync(skillPath, "utf8");
const agent = fs.readFileSync(agentPath, "utf8");
const errors = [];

const frontmatter = skill.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
if (!frontmatter) errors.push("SKILL.md must start with YAML frontmatter");
else {
  const lines = frontmatter[1].split(/\r?\n/).filter(Boolean);
  const keys = lines.map((line) => line.split(":", 1)[0].trim());
  if (keys.join(",") !== "name,description") errors.push("SKILL.md frontmatter must contain only name and description");
  if (!frontmatter[1].includes("name: generate-region-layout")) errors.push("skill name must match the repository directory");
}
if (!agent.includes('default_prompt: "Use $generate-region-layout')) errors.push("agents/openai.yaml default_prompt must invoke $generate-region-layout");
if (!fs.existsSync(path.join(root, "references", "layout-contract.md"))) errors.push("layout contract reference is missing");
if (!fs.existsSync(path.join(root, "references", "runtime-compatibility.json"))) errors.push("runtime compatibility reference is missing");
else {
  const compatibility = JSON.parse(fs.readFileSync(path.join(root, "references", "runtime-compatibility.json"), "utf8"));
  if (!/^\d+\.\d+\.\d+$/.test(String(compatibility.skill?.version || ""))) errors.push("skill runtime version is missing or invalid");
}
if (!fs.existsSync(path.join(root, "scripts", "resolve-layout-engine.mjs"))) errors.push("engine resolver is missing");
if (!fs.existsSync(path.join(root, "scripts", "check-runtime.mjs"))) errors.push("runtime checker is missing");
if (!fs.existsSync(path.join(root, "scripts", "check-agent-installation.mjs"))) errors.push("Agent installation checker is missing");

if (errors.length) {
  process.stderr.write(`${JSON.stringify({ valid: false, errors }, null, 2)}\n`);
  process.exit(1);
}
process.stdout.write(`${JSON.stringify({ valid: true, skill: "generate-region-layout" }, null, 2)}\n`);
