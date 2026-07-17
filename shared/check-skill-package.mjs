#!/usr/bin/env node

/**
 * Generic skill structure validator.
 * Usage: node shared/check-skill-package.mjs <skill-name>
 *
 * Validates:
 * - SKILL.md exists and has correct YAML frontmatter (name, description)
 * - agents/openai.yaml exists and references the skill via $<skill-name>
 * - evals/evals.json exists and skill_name matches
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skillName = process.argv[2];

if (!skillName) {
  process.stderr.write("Usage: node shared/check-skill-package.mjs <skill-name>\n");
  process.exit(1);
}

const skillRoot = path.join(root, "skills", skillName);

if (!fs.existsSync(skillRoot)) {
  process.stderr.write(JSON.stringify({ valid: false, errors: [`Skill directory not found: skills/${skillName}`] }, null, 2) + "\n");
  process.exit(1);
}

const errors = [];

// Check SKILL.md
const skillPath = path.join(skillRoot, "SKILL.md");
if (!fs.existsSync(skillPath)) {
  errors.push("SKILL.md is missing");
} else {
  const skill = fs.readFileSync(skillPath, "utf8");
  const frontmatter = skill.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!frontmatter) {
    errors.push("SKILL.md must start with YAML frontmatter");
  } else {
    const lines = frontmatter[1].split(/\r?\n/).filter(Boolean);
    const keys = lines.map((line) => line.split(":", 1)[0].trim());
    if (!keys.includes("name") || !keys.includes("description")) {
      errors.push("SKILL.md frontmatter must contain name and description");
    }
    if (!frontmatter[1].includes(`name: ${skillName}`)) {
      errors.push(`SKILL.md frontmatter name must be '${skillName}'`);
    }
  }
}

// Check agents/openai.yaml
const agentPath = path.join(skillRoot, "agents", "openai.yaml");
if (!fs.existsSync(agentPath)) {
  errors.push("agents/openai.yaml is missing");
} else {
  const agent = fs.readFileSync(agentPath, "utf8");
  if (!agent.includes(`$${skillName}`)) {
    errors.push(`agents/openai.yaml default_prompt must invoke $${skillName}`);
  }
}

// Check evals/evals.json
const evalsPath = path.join(skillRoot, "evals", "evals.json");
if (!fs.existsSync(evalsPath)) {
  errors.push("evals/evals.json is missing");
} else {
  try {
    const evalsData = JSON.parse(fs.readFileSync(evalsPath, "utf8"));
    if (evalsData.skill_name !== skillName) {
      errors.push(`evals/evals.json skill_name must be '${skillName}', got '${evalsData.skill_name}'`);
    }
    if (!Array.isArray(evalsData.evals) || evalsData.evals.length === 0) {
      errors.push("evals/evals.json must contain at least one eval");
    }
  } catch (e) {
    errors.push(`evals/evals.json is not valid JSON: ${e.message}`);
  }
}

if (errors.length) {
  process.stderr.write(JSON.stringify({ valid: false, skill: skillName, errors }, null, 2) + "\n");
  process.exit(1);
}

process.stdout.write(JSON.stringify({ valid: true, skill: skillName }, null, 2) + "\n");
