# 变更日志

[English](CHANGELOG.md)

本项目所有重要变更将记录在此文件中。

格式基于 [Keep a Changelog](https://keepachangelog.com/)，项目遵循[语义化版本](https://semver.org/)。

## [未发布]

### 新增

- 多 skill 仓库结构，使用 `skills/` 目录
- 共享验证工具 (`shared/check-skill-package.mjs`)
- Skill 和 eval 的 JSON Schema (`shared/skill-schema.json`, `shared/eval-schema.json`)
- 新 skill 模板 (`templates/`)
- 统一 CI 工作流，自动发现 skill
- 仓库文档（中英双版）：README、CONTRIBUTING、CODE_OF_CONDUCT、SECURITY、CHANGELOG
- GitHub 模板：Issue 模板（缺陷、功能、新 skill）、PR 模板
- 开发者文档：`docs/skill-spec.md`、`docs/engine-discovery.md`、`docs/eval-guide.md`
- Business Source License 1.1 商业保护许可

### 变更

- 将 `generate-region-layout` skill 移入 `skills/generate-region-layout/`
- 更新 CI 为动态发现并验证所有 skill

## [0.6.0] - 2024-xx-xx

### 初始版本

- `generate-region-layout` skill，完整 region plan 编排
- Facility 网格、选择、排除支持
- WISE 旧版适配器
- MCP 和 CLI 执行路径
