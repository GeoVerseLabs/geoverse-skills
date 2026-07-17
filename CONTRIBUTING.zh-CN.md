# 贡献指南

[English](CONTRIBUTING.md)

## 添加新 Skill

### 1. 从模板创建

```bash
cp -r templates/ skills/<your-skill-name>/
```

### 2. 填写必需文件

#### SKILL.md

```yaml
---
name: your-skill-name
description: 一句话描述这个 skill 的用途和触发条件。
---
```

正文包含：Requirements、Workflow、Defaults、Execution Choice、Output Discipline。

#### agents/openai.yaml

```yaml
interface:
  display_name: "Your Skill Name"
  short_description: "简短描述"
  default_prompt: "Use $your-skill-name to ..."
```

#### evals/evals.json

```json
{
  "skill_name": "your-skill-name",
  "evals": [
    {
      "id": 1,
      "prompt": "用户提示",
      "expected_output": "预期输出描述",
      "files": []
    }
  ]
}
```

### 3. 添加领域文档

将契约、能力矩阵、质量门禁、示例数据放入 `references/`。

### 4. 添加可执行脚本

将验证器、生成器等脚本放入 `scripts/`。所有脚本使用 `.mjs` 后缀，Node.js 20+ 兼容。

### 5. 验证

```bash
node shared/check-skill-package.mjs your-skill-name
```

### 6. 提交 PR

- 分支命名: `skill/<skill-name>` 或 `feat/<skill-name>`
- PR 标题: `feat(skills): add <skill-name>`
- 确保 CI 通过

## 命名规范

- Skill 名称: 小写、连字符分隔 (e.g., `generate-region-layout`)
- 名称一致性: 目录名 = SKILL.md `name` = evals.json `skill_name`
- 目录结构: 严格遵循 canonical layout

## 修改现有 Skill

1. 修改代码
2. 更新 `evals/evals.json` 如果行为变化
3. 运行 `node shared/check-skill-package.mjs <skill-name>` 验证结构
4. 如果有 scripts，确保 `node --check` 通过

## 共享工具 (shared/)

如果你的改动对所有 skill 通用（如校验逻辑增强），请修改 `shared/` 目录下的文件，并确保对所有现有 skill 的 CI 无破坏。
