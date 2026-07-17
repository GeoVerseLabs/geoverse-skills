# 引擎发现机制

Skills 是薄编排层，核心计算在外部引擎中完成。本文档说明 skill 如何发现和绑定外部引擎。

## 解析顺序

引擎解析按以下优先级查找（首个命中即返回）：

1. **显式参数** — `--engine-root <path>` CLI 参数
2. **环境变量** — `GEOVERSE_LAYOUT_ROOT`
3. **已安装包** — 当前项目 `node_modules` 中的 `@geoverse/layout-engine`
4. **工作区遍历** — 从 CWD 和 skill 目录向上搜索 GeoVerse workspace 结构

## 候选路径

对每个搜索根，检查以下候选：

```
<root>/src/index.mjs
<root>/packages/layout-engine/src/index.mjs
<root>/geoverse-layout-mcp/packages/layout-engine/src/index.mjs
<root>/node_modules/@geoverse/layout-engine/src/index.mjs
<root>/wise/packages/layout-engine/src/index.mjs
```

## 错误处理

解析失败时抛出错误码 `GEOVERSE_LAYOUT_ENGINE_NOT_FOUND`，附带已尝试的路径列表（最多 12 条）。

Skill 脚本不应假设固定安装路径，也不应在引擎不可用时伪造结果。

## 关联包文件解析

`resolveGeoVersePackageFile(engineEntry, packageName, relativeFile)` 用于定位同一 workspace 中的其他包文件（如 MCP app 资源）。基于已解析的 engine entry 推导 packages 根目录。

## 环境配置示例

### 开发环境（GeoVerse workspace 本地）

```powershell
# 无需额外配置，workspace 遍历自动发现
cd path/to/geoverse-layout-mcp
node path/to/skills/generate-region-layout/scripts/generate-layout.mjs request.json
```

### CI 环境

```bash
export GEOVERSE_LAYOUT_ROOT=/path/to/layout-engine
node shared/check-skill-package.mjs generate-region-layout
```

### 独立使用

```powershell
node scripts/generate-layout.mjs --engine-root C:\projects\geoverse request.json
```

## 新 Skill 引擎绑定

如果新 skill 使用不同的外部引擎：

1. 在 `scripts/` 中创建类似 `resolve-<engine>.mjs` 的解析器
2. 遵循相同的解析优先级模式
3. 使用语义化错误码（如 `<ENGINE>_NOT_FOUND`）
4. 在 SKILL.md 的 Requirements 章节声明依赖
