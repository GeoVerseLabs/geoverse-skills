# GeoVerse Region Plan 验证提示

以下提示均为只读验证，不授权保存、修改 Facility 或写入业务数据。

## 1. 会话可视化

```text
使用示例 Facility DEMO_F1 调用 geoverse_region_plan_visualize。Grid 使用 3 ft x 3 ft、coveragePadding=1.5 ft；规划范围使用包含端点的 topLeft=[0,0]、bottomRight=[250,250]；排除范围使用 topLeft=[50,180]、bottomRight=[100,220]。排布使用 horizontal、Single、drawStart=aisle、aisleWidth=15、bayDepth=20、bayWidth=8、bayDeepNum=1、locType=ground；编号 prefix=PLAN-、version=version_row、startRow=1、startNum=1、digits=3；maxItems=10000、overflowPolicy=reject、exclusionPolicy=allow_touch、enforceFacility=true。报告 gridVersion、Manifest 行列与总格数、规划与排除统计、生成与拒绝统计、五类图层计数、requestDigest、mapResourceUri 和 htmlResourceUri。区分“后端已生成”和“宿主已渲染卡片”；未渲染时提供离线 HTML，不启动旧 Viewer。
```

基线期望：Manifest `402 x 303 = 121806`；规划 `63001` 格；排除 `2091` 格；生成 `1845`；Facility 拒绝 `49`；排除拒绝 `80`；图层数量 `1/1/1/1/1845`；digest `ebaba8dd2f9bbc1fb28bde6a80cc913d89684e8eee4a39bd7dbdc6c2b943ca74`。

## 2. 包含端点范围

```text
读取示例 Facility DEMO_F1，使用 3 ft x 3 ft、padding 1.5 ft 的 Grid。把 topLeft=[0,150] 到 bottomRight=[150,250] 视为包含两个端点的真实格子，调用 geoverse_facility_grid_selection，不物化全部 cell。报告 gridVersion、规范化半开范围、行列数、单元数、宽和高。
```

期望：rows `[0,151)`、columns `[150,251)`、`151 x 101 = 15251`、宽 `303 ft`、高 `453 ft`。

## 3. 排除范围统计对比

```text
对同一 DEMO_F1 规划输入分别执行不含排除范围和包含 topLeft=[50,180]、bottomRight=[100,220] 排除范围的 geoverse_region_plan_preview。比较 planningCellCount、exclusionCellCount、attemptedCount、generatedCount、rejectedByFacility、rejectedByExclusion 和 overflowCount。不要把排除格数与候选拒绝数混为一谈。
```

## 4. gridVersion 失败契约

```text
对 DEMO_F1 标准 Grid 使用 selection {gridVersion:"stale",topLeft:[0,150],bottomRight:[150,250]}。调用必须失败并报告 GRID_VERSION_MISMATCH；不要删除版本保护后重试。
```
