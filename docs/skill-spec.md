# Skill 规范

本文档定义 GeoVerse Skills 仓库中每个 skill 的结构规范。

## 目录结构

```
skills/<skill-name>/
├── SKILL.md              (必需)
├── agents/
│   └── openai.yaml       (必需)
├── evals/
│   └── evals.json        (必需)
├── references/           (必需，至少包含一个文件)
│   ├── *.md              (领域文档)
│   └── *.json            (示例数据)
└── scripts/              (推荐)
    └── *.mjs             (Node.js 20+ 可执行脚本)
```

## SKILL.md 规范

### Frontmatter (YAML)

| 字段 | 类型 | 必需 | 说明 |
|------|------|:----:|------|
| `name` | string | ✅ | Skill 标识符，必须匹配目录名，格式: `^[a-z][a-z0-9-]*$` |
| `description` | string | ✅ | 一句话描述，至少 20 字符，说明用途和触发条件 |

### 正文结构 (Markdown)

推荐章节（按顺序）：

1. **标题** — `# <Display Name>`
2. **概述** — 简短说明
3. **Requirements** — 运行时依赖
4. **Workflow** — 编号步骤，包含对 references/ 的引用链接
5. **Defaults** — 领域中性的默认值
6. **Execution Choice** — 何时用 MCP / CLI / 库
7. **Output Discipline** — 大结果处理策略

### 引用约定

在 Workflow 中通过相对路径引用 references 文档：

```markdown
Read [references/layout-contract.md](references/layout-contract.md) when building a request.
```

## agents/openai.yaml 规范

```yaml
interface:
  display_name: "Human Readable Name"    # 必需
  short_description: "Brief description" # 必需
  default_prompt: "Use $<skill-name> to ..." # 必需，必须包含 $<skill-name>
```

## evals/evals.json 规范

```json
{
  "skill_name": "<skill-name>",
  "evals": [
    {
      "id": 1,
      "prompt": "用户输入",
      "expected_output": "预期行为描述",
      "files": ["可选的上下文文件路径"]
    }
  ]
}
```

- `skill_name` 必须匹配目录名
- 至少包含 1 个 eval
- `id` 在文件内唯一递增
- `files` 为空数组或包含相对路径

## references/ 规范

- 至少包含一个领域文档
- Markdown 文件用于契约、能力矩阵、工作流说明
- JSON 文件用于示例请求/响应数据
- 文件名使用小写连字符命名

## scripts/ 规范

- 所有脚本使用 `.mjs` 后缀（ES Modules）
- 必须通过 `node --check` 语法验证
- 必须兼容 Node.js 20+
- 不依赖全局安装的 npm 包（通过动态发现外部引擎）
- 推荐包含一个自检脚本（如 `check-skill-package.mjs`），但统一校验使用 `shared/check-skill-package.mjs`

## 版本控制

- 每个 skill 通过 SKILL.md 的 `schemaVersion`（如果适用）或 git history 追踪变化
- 破坏性变更需要更新 evals 并在 PR 中说明
