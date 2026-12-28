# GeoVerse 使用与连接说明

## 能力边界

- `@geoverse/layout-engine` 负责确定性几何、Grid Manifest、选择范围、排除范围、排布和编号。
- `@geoverse/layout-mcp-app` 是只读 Agent 适配层，不保存或修改生产业务数据。
- `geoverse_region_plan_visualize` 返回会话摘要、MCP App 元数据、完整 Map Resource 和离线 HTML Resource。
- MCP App 是否内联渲染由宿主能力决定；不支持时使用 `htmlResourceUri` 或导出脚本。
- 引擎保留 WISE legacy adapter，用于兼容旧配置和位置记录；这不是核心协议的前置依赖。

## MCP 选择

1. 只看 Manifest：`geoverse_facility_grid_preview`。
2. 将两个包含端点的格子转换成规划边界：`geoverse_facility_grid_selection`。
3. 检查完整规划但不生成几何：`geoverse_region_plan_preview`。
4. 生成纯数据：`geoverse_region_plan_generate`。
5. 生成并展示：`geoverse_region_plan_visualize`。
6. 继续读取 placement：`geoverse_layout_get_features`，跟随 `page.nextOffset` 直到 `null`。

## 本地脚本

先检查当前运行时。该命令会报告 Node.js、Engine、MCP App、加载来源和 Widget URI，并在版本不兼容时失败：

```powershell
node scripts/check-runtime.mjs --engine-root <workspace>
```

显式指定引擎工作区：

```powershell
node scripts/generate-layout.mjs --engine-root <workspace> references/sample-request.json
```

生成 Facility Grid：

```powershell
node scripts/generate-facility-grid.mjs <facility.json> --facility DEMO_F1 --engine-root <workspace>
```

预览并生成 Region Plan：

```powershell
node scripts/generate-region-plan.mjs references/sample-region-plan.json --facility-file <facility.json> --facility DEMO_F1 --engine-root <workspace> --preview --summary
node scripts/generate-region-plan.mjs references/sample-region-plan.json --facility-file <facility.json> --facility DEMO_F1 --engine-root <workspace> --summary
```

导出无宿主 HTML：

```powershell
node scripts/export-region-plan.mjs references/sample-region-plan.json --facility-file <facility.json> --facility DEMO_F1 --engine-root <workspace> --output-dir <artifact-dir>
```

引擎解析顺序：`--engine-root`、`GEOVERSE_LAYOUT_ROOT`、当前项目已安装的 `@geoverse/layout-engine`、最近的 GeoVerse workspace。解析失败返回 `GEOVERSE_LAYOUT_ENGINE_NOT_FOUND`。

显式路径或环境变量无效时不会回退到其他安装；旧 WISE workspace 也不会被隐式加载。支持版本以 [runtime-compatibility.json](runtime-compatibility.json) 为准。

## Agent 配置

开发和桌面 Agent 使用固定版本的 stdio MCP：

```powershell
codex mcp add geoverse-layout -- npx -y @geoverse/layout-mcp-app@0.6.0
```

不要在可复现环境中使用未固定版本的 `@latest`。Skill 与 MCP 是两个独立安装面：安装 Skill 不会自动注册 MCP Server；更新后需要刷新或重启 Host，并在新会话中确认存在 `geoverse_region_plan_visualize` 等 `geoverse_*` 工具。

安装完成后，在已安装 Skill 目录中执行以下命令。它会拒绝缺失、重复安装和版本不一致，`--skills-root` 应指向 Agent 实际加载的 Skills 根目录：

```powershell
node scripts/check-agent-installation.mjs --skills-root "${env:CODEX_HOME}\skills"
```

## HTTP MCP

```powershell
npx --yes --package @geoverse/layout-mcp-app@0.6.0 geoverse-layout-mcp-http
```

默认监听 `127.0.0.1:8788`，路径为 `/mcp` 和 `/health`。非回环绑定必须同时设置 `GEOVERSE_MCP_ALLOWED_HOSTS`。

## 大结果纪律

- 对话中只返回摘要、分页和资源 URI。
- 完整 placement 通过分页工具或 `geoverse-layout://results/{digest}` 读取。
- 完整可视化通过 `geoverse-layout://maps/{digest}` 读取。
- 离线 HTML 超过 10 MiB 时返回 `MAP_EXPORT_TOO_LARGE`，改用 JSON 与分页资源。
