# GeoVerse Skills

[English](README.md)

GeoVerse AI Agent 能力的多 Skill 仓库。

## Skills

| 名称 | 描述 | 状态 |
|------|------|------|
| [generate-region-layout](skills/generate-region-layout/) | 设施网格/矩形 → 确定性布局规划 | ✅ 生产 |

## 快速上手

```bash
# 验证指定 skill
node shared/check-skill-package.mjs generate-region-layout

# 验证所有 skill（与 CI 一致）
for dir in skills/*/; do node shared/check-skill-package.mjs "$(basename "$dir")"; done
```

## Agent 安装

只将 `skills/generate-region-layout` 安装到 `$CODEX_HOME/skills/generate-region-layout`，不要在 `$CODEX_HOME/skills` 中保留第二个同名备份 Skill。MCP Server 独立配置并固定版本：

```bash
codex mcp add geoverse-layout -- npx -y @geoverse/layout-mcp-app@0.6.0
```

在已安装 Skill 目录执行 `node scripts/check-agent-installation.mjs`，拒绝缺失、重复或过期副本；再执行 `node scripts/check-runtime.mjs`，确认 Engine `0.7.x`、MCP App `0.6.x` 和 `ui://geoverse/region-plan-map-v2.html`。安装 Skill 或修改 MCP 后开启新的 Agent 会话。

## 创建新 Skill

```bash
cp -r templates/ skills/<new-skill-name>/
# 编辑 SKILL.md, agents/openai.yaml, evals/evals.json
# 然后验证:
node shared/check-skill-package.mjs <new-skill-name>
```

详细步骤见 [templates/README.md](templates/README.md)。

## 仓库结构

```
geoverse-skills/
├── README.md                 ← 英文版
├── README.zh-CN.md           ← 当前文件
├── CONTRIBUTING.zh-CN.md     ← 如何新增或修改 skill
├── shared/                   ← 跨 skill 共享工具和 schema
│   ├── check-skill-package.mjs
│   ├── skill-schema.json
│   └── eval-schema.json
├── templates/                ← 新 skill 脚手架
│   ├── SKILL.md
│   ├── agents/openai.yaml
│   ├── evals/evals.json
│   ├── references/
│   └── scripts/
├── skills/                   ← 所有 skill 存放于此
│   └── <skill-name>/
│       ├── SKILL.md          ← 定义和工作流
│       ├── agents/           ← Agent 接口配置
│       ├── evals/            ← 评估用例
│       ├── references/       ← 领域知识
│       └── scripts/          ← 可执行工具
├── docs/                     ← 跨领域文档
└── .github/workflows/ci.yml  ← 统一 CI
```

## Skill 标准结构

`skills/` 下的每个 skill 必须遵循：

| 路径 | 必需 | 用途 |
|------|:----:|------|
| `SKILL.md` | ✅ | Frontmatter (`name`, `description`) + 工作流文档 |
| `agents/openai.yaml` | ✅ | Agent 显示名、简短描述、默认提示词 |
| `evals/evals.json` | ✅ | 评估用例（提示词和预期输出） |
| `references/` | ✅ | 领域特定的契约、能力、示例 |
| `scripts/` | 推荐 | 可执行工具（验证器、生成器、适配器） |

## CI

统一 CI 工作流自动发现 `skills/` 下所有 skill 并执行：
1. 通过 `shared/check-skill-package.mjs` 进行结构校验
2. 对所有 `.mjs` 脚本进行语法检查
3. 如果存在示例数据和验证器，执行领域特定校验
4. 执行运行时解析测试和基于已发布 GeoVerse npm 包的干净安装冒烟测试

## 许可证

本项目采用 [Business Source License 1.1](LICENSE) 许可。详见 LICENSE 文件。
