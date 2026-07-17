## Summary / 概述

Brief description of the changes.

简要描述变更内容。

## Type / 类型

- [ ] New skill / 新 skill
- [ ] Skill enhancement / Skill 增强
- [ ] Bug fix / 缺陷修复
- [ ] Documentation / 文档
- [ ] Shared tooling / 共享工具
- [ ] CI/CD

## Changes / 变更内容

- ...
- ...

## Skill(s) Affected / 受影响的 Skill

- `<skill-name>` or "shared" / "none"

## Testing / 测试

How were the changes validated?

如何验证这些变更？

- [ ] `node shared/check-skill-package.mjs <skill-name>` passes
- [ ] All scripts pass `node --check`
- [ ] Evals updated (if behavior changed)
- [ ] Manual testing with engine (describe below)

### Test Details / 测试细节

...

## Breaking Changes / 破坏性变更

Are there any breaking changes? If yes, describe the migration path.

是否有破坏性变更？如有，描述迁移路径。

## Checklist / 清单

- [ ] Follows [CONTRIBUTING.md](../CONTRIBUTING.md) guidelines
- [ ] SKILL.md frontmatter is correct
- [ ] agents/openai.yaml references `$<skill-name>`
- [ ] evals/evals.json `skill_name` matches directory
- [ ] CI passes
