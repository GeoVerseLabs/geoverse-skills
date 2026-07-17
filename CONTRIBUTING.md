# Contributing

[中文版](CONTRIBUTING.zh-CN.md)

## Adding a New Skill

### 1. Create from Template

```bash
cp -r templates/ skills/<your-skill-name>/
```

### 2. Fill in Required Files

#### SKILL.md

```yaml
---
name: your-skill-name
description: One-sentence description of the skill's purpose and trigger conditions.
---
```

Body should contain: Requirements, Workflow, Defaults, Execution Choice, Output Discipline.

#### agents/openai.yaml

```yaml
interface:
  display_name: "Your Skill Name"
  short_description: "Brief description"
  default_prompt: "Use $your-skill-name to ..."
```

#### evals/evals.json

```json
{
  "skill_name": "your-skill-name",
  "evals": [
    {
      "id": 1,
      "prompt": "A representative user prompt",
      "expected_output": "Expected behavior description",
      "files": []
    }
  ]
}
```

### 3. Add Domain Documents

Place contracts, capability matrices, quality gates, and sample data in `references/`.

### 4. Add Executable Scripts

Place validators, generators, and other scripts in `scripts/`. All scripts use `.mjs` extension and must be compatible with Node.js 20+.

### 5. Validate

```bash
node shared/check-skill-package.mjs your-skill-name
```

### 6. Submit a PR

- Branch naming: `skill/<skill-name>` or `feat/<skill-name>`
- PR title: `feat(skills): add <skill-name>`
- Ensure CI passes

## Naming Convention

- Skill name: lowercase, hyphen-separated (e.g., `generate-region-layout`)
- Consistency: directory name = SKILL.md `name` = evals.json `skill_name`
- Structure: strictly follow the canonical layout

## Modifying an Existing Skill

1. Make your changes
2. Update `evals/evals.json` if behavior changes
3. Run `node shared/check-skill-package.mjs <skill-name>` to validate structure
4. If scripts are modified, ensure `node --check` passes

## Shared Tooling (shared/)

If your change applies to all skills (e.g., enhanced validation logic), modify files under `shared/` and ensure no CI breakage for any existing skill.
