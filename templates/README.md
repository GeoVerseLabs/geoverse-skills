# Skill Template

Use this template to bootstrap a new skill.

## Steps

1. Copy this entire `templates/` directory to `skills/<your-skill-name>/`.
2. Replace all `<skill-name>` placeholders with your actual skill identifier (lowercase, hyphenated).
3. Replace `<Skill Display Name>` with a human-readable name.
4. Fill in `SKILL.md` with your workflow, requirements, and domain knowledge references.
5. Configure `agents/openai.yaml` with the appropriate trigger prompt.
6. Add at least one eval case to `evals/evals.json`.
7. Place domain knowledge documents in `references/`.
8. Add executable scripts to `scripts/`.
9. Run `node shared/check-skill-package.mjs <your-skill-name>` to validate.

## Naming Convention

- Skill name: lowercase, hyphenated (e.g., `generate-region-layout`, `analyze-floor-plan`)
- Must match: directory name, SKILL.md frontmatter `name`, evals.json `skill_name`
