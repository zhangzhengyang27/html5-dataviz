# 下架 ECharts / AntV 示例库（保留依赖库）— 设计规格

- 日期：2026-12-06
- 状态：待审阅
- 分支：`refactor/delist-echarts-antv`（基于 `fix/ci-red-cleanup`）
- 性质：内容下架 + 依赖这些内容的功能代码清理。不新增示例，不做编辑器。

## 1. 目标

把站点从「5 个示例库 + 22 个大屏」收窄为「3 个 3D 示例库 + 22 个大屏」：

- 下架 ECharts 257 条、AntV 240 条，共 497 个示例及其组件、缩略图、数据文件。
- 删除只为这些示例服务的功能代码，不留休眠代码。
- `echarts`、`echarts-gl`、`vue-echarts`、`@antv/g2plot`、`@echarts-x/*` 这些依赖保留，大屏不受影响。

## 2. 决策记录

以下 6 项由站点维护者在 2026-12-06 拍板，实现时不再重新讨论：

| 问题 | 决定 |
|---|---|
| 示例范围 | 497 条全部下架；依赖库保留 |
| 依赖示例的功能代码 | 连代码一起删干净 |
| 受影响的 3 个场景集合 | 能用现有内容填的填，填不了的删 |
| 旧地址 | 不做特殊处理，走现有页面 |
| 检索评估集与可信徽章 | 同步缩减并改口径 |
| 可信信息面板 | 保留，沉浸页点击徽章展开 |

背景数据（不再复核）：497 条的来源全部指向官方（echarts 257/257、antv 235/240）；下架前场景集合 44 个条目里有 22 个、可信徽章 Top 100 里有 40 条、检索评估 60 条里约 30 条依赖这两库。

## 3. 终态

| 项 | 下架前 | 下架后 |
|---|---|---|
| 示例库 | echarts、antv、three、webgl、cesium | three 625、webgl 150、cesium 60，共 835 |
| 导航 | 「图表库」下拉（echarts、antv）+ 3 个独立项 | 3 个独立导航项，无下拉 |
| `/charts` 默认跳转 | `/charts/echarts` | `/charts/three` |
| 场景集合 | 6 个 / 44 条 | 5 个 / 每个仍为 6–8 条 |
| 检索评估集 | 60 条 / 6 个场景 | 30 条 / 3 个场景 |
| 可信徽章 | Top 100 | Top 60（three 20、webgl 15、cesium 15、大屏 10） |
| 详情页形态 | 沉浸态 + 非沉浸态 | 仅沉浸态 |
| `public/` 体积 | 878 MB | 约 805 MB（构建后以实测为准） |

## 4. 删除清单

### 4.1 数据

- `src/data/charts/echarts.json`、`src/data/charts/antv.json`
- `src/data/trust/echarts.json`、`src/data/trust/antv.json`
- `scripts/trust-audit-results.json` 中 library 为 echarts、antv 的 40 条记录

### 4.2 示例组件

- `src/chart-examples/echarts/`（整个目录，含 `gl-compat.ts`、`fallback-shims.ts`、`fallback/`）
- `src/chart-examples/antv/`（整个目录，含 `plotRegistry.ts`、`installAntVPlotRegistry.ts`）
- `src/chart-examples/EChartDemo.vue`
- `src/chart-examples/loadScript.ts`（只被 EChartDemo 和 ChartExampleRenderer 引用）

### 4.3 功能代码

| 模块 | 文件 | 删除理由 |
|---|---|---|
| JSON 兜底渲染链 | `components/chart-examples/ChartExampleRenderer.vue`、`VueSfcRenderer.vue` | 只服务 JSON 条目与沙箱编译，3D 库走 `useLocalExample` |
| 沙箱编译 | `utils/sfc-modules.ts`、`sfcRuntime.ts`、`sfc-typescript.ts` | 只被上一行引用 |
| 换数据 / 配色 | `components/chart-examples/DataSwapDialog.vue` | 只有 echarts / antv 示例支持 |
| 数据映射与解析 | `utils/echartsData.ts`、`antvData.ts`、`parseTabular.ts` | 只被换数据与工具条引用 |
| 类型字段 | `src/types/chart-examples.ts` 里的 `optionCode`、`componentCode` | 只给兜底链用；三个 3D 库的 `loaderKind` 全部是 `local`。以 typecheck 结果为准，只删确认无人使用的字段 |

`utils/highlighter.ts` 与 `SourceCodeModal.vue` 保留：「查看源码」仍用它们。

### 4.4 资产

- `public/echarts-thumbs/`（4.0 MB）
- `public/chart-thumbs/`（2.6 MB，全部是 antv 缩略图）
- `public/echarts-data/`（66 MB），**例外**：保留 `public/echarts-data/data/asset/geo/china.json`，业务大屏在用

其他共享资产目录（`map-geojson`、`big-data-platform` 等）不在本次删除范围内。构建后跑 `pnpm assets:audit`，把疑似无引用的文件清单作为后续候选报告，不自动删除。

### 4.5 测试

- `src/chart-examples/__tests__/EChartDemo.test.ts`、`fallback-shims.test.ts`
- `src/components/chart-examples/__tests__/` 下 ChartExampleRenderer、VueSfcRenderer 的测试
- `src/utils/__tests__/antvData.spec.ts`、`echartsData.spec.ts`、`parseTabular.spec.ts`
- `src/views/__tests__/ChartExampleDetailPage.breadcrumb.test.ts`（面包屑随非沉浸态一起移除）

### 4.6 不删的历史脚本

`sweep-fallback.mjs`、`slim-chart-json.mjs`、`repair-antv-fallback.mjs` 的作用对象已不存在，但按 `scripts/README.md`「一次性迁移脚本保留追溯」的约定原样保留。

## 5. 修改清单

### 5.1 配置与数据

| 文件 | 改动 |
|---|---|
| `src/config/chartLibraries.ts` | 删 echarts、antv 两项；`nav` 字段失去意义，连同类型里的定义一起删除 |
| `src/config/chartLibraryCounts.ts` | 由 `pnpm counts:sync` 重新生成 |
| `src/config/chartLibrarySections.ts` | 删 echarts、antv 的分区定义 |
| `src/chart-examples/manifest.ts` | 删 `echartsLocalManifest`、`antvLocalManifest` 及其在 `LOCAL_LIBRARY_MANIFESTS` 里的登记 |
| `src/api/chart-examples.ts` | 删两个 JSON 的懒加载登记；省略 library 时的扫描顺序与注释同步修改 |
| `src/api/search/groups.ts`、`score.ts`、`index.ts` | 库顺序与分组标签里去掉 echarts、antv；`index.ts` 的注释改为 22 条大屏 + 835 条图表示例 |
| `src/data/search/synonyms.ts` | 删除 `libraries` 只含 echarts 或 antv 的条目；与 3D 库共用的条目保留 |
| `src/data/search/eval-queries.json` | 只保留「监控大屏」「地理态势」「3D 展示」3 个场景的 30 条 |
| `src/data/trust/index.ts` | 删两个库的导入与登记 |
| `src/router/routes.ts` | `/charts` 改跳 `/charts/three`；删除通用的 `/charts/:library/:id` 记录；three / webgl / cesium 的三条显式记录不变 |

### 5.2 界面

| 文件 | 改动 |
|---|---|
| `src/components/layout/AppHeader.vue` | 删除「图表库」下拉及其外点关闭、展开状态、高亮互斥逻辑；三个库都渲染为顶级导航项；图标映射去掉 echarts、antv |
| `src/views/ChartExampleDetailPage.vue` | 删除全部 `!immersive` 分支（页头、面包屑、骨架屏、TrustPanel 原挂载点、ChartExampleRenderer 挂载点、非沉浸工具条）；`immersive`、`headerVisible` 两个恒定值的一层判断收掉 |
| `src/components/chart-examples/ExampleToolbar.vue` | 删除换数据、配色、重置相关代码与 prop；只剩「截图」「源码」；`immersive` prop 随之失去意义，删除 |
| `src/views/ChartLibraryPage.vue` | 「未找到该图表库」页面的按钮改为「浏览 Three.js 示例」→ `/charts/three`；清理 echarts / antv 专属的图标映射与注释 |
| `src/views/NotFoundPage.vue` | 返回入口从 `/charts/echarts` 改为 `/charts/three` |
| `src/views/DataVisualizationHomePage.vue` | 库元信息表删 echarts、antv；总数表达式改为三库之和；页脚版权行去掉 ECharts、AntV |
| `src/views/chart-library/ChartCard.vue` | 只改注释；`object-fit: cover` 的行为不动 |
| `index.html` | description、keywords、og:description 三处去掉 ECharts、AntV，示例数改 835 |

### 5.3 工具与埋点

| 文件 | 改动 |
|---|---|
| `src/utils/exportChart.ts` | 去掉 antv 分支与相关注释 |
| `src/composables/useTelemetry.ts` | 去掉 `data_swap`、`theme_change` 事件及其字段定义 |
| `src/composables/useLocalExample.ts` | 只改注释 |

### 5.4 构建配置

| 文件 | 改动 |
|---|---|
| `tsconfig.json` | 删除 `exclude` 里 `src/chart-examples/echarts/fallback`、`src/chart-examples/antv/fallback` 两项 |
| `vite.config.ts` | 删除 `@antv` 的 `manualChunks` 规则；echarts、echarts-gl 的规则保留（大屏在用） |

### 5.5 脚本

| 文件 | 改动 |
|---|---|
| `scripts/smoke.mjs` | 页面清单去掉 `/charts/echarts`、`/charts/antv`、`/charts/echarts/area-simple`；删除非沉浸详情、GL globe 两段断言；详情页代表改用 three / webgl / cesium 各一条 |
| `scripts/gen-sitemap.ts`、`scripts/gen-chart-counts.mjs` | 库清单改为三项 |
| `scripts/audit-trust.ts`、`gen-trust.ts`、`validate-trust.ts` | 库清单与版本、许可映射去掉 echarts、antv |
| `scripts/eval-search.ts` | 只改注释里的「60 条」 |

## 6. 新增与改造

### 6.1 可信信息面板改为点徽章展开

- 沉浸页右上角的 `TrustBadge` 外包一层 `button`，带 `aria-expanded`。
- 点击后面板出现在徽章正下方，内容是现有的 `TrustPanel`（含「报告失效」）。
- 再次点击、按 Esc、点击面板与按钮之外的区域都会关闭。
- 面板用 `v-if` 直接显隐，不使用 `<Transition>`。原因：内嵌浏览器在后台会冻结 `requestAnimationFrame`，过渡动画永不结束。
- `TrustBadge` 组件本身保持非交互，列表卡片与大屏详情页的用法不变。

### 6.2 场景集合

| 集合 | 处理 | 条目来源 |
|---|---|---|
| 监控大屏 | 不变 | 7 个大屏 |
| 地理态势 | 删去 `echarts.effectScatter-bmap`、`echarts.geo-svg-map`，补入 `webgl.b-globe`（TopoJSON 3D 地球） | 剩 2 个大屏 + 4 条 3D 示例 |
| 3D 展示 | 删去 `echarts.gl-animating-contour-on-globe`，同主题补入 `three.pointsEarth`（粒子地球）；若它没有缩略图则用 `three.globeParticle` | 剩 1 个大屏 + 7 条 3D 示例 |
| 经营汇报 | 重建为 7 个大屏，均不在「监控大屏」里 | `report-dashboard`、`sales-analysis`、`echarts-vision`、`data-analysis-template`、`bank-data-viz`、`dashboard`、`mobile-sales-dashboard` |
| 教学示例 | 重建为 8 条 | three 课程分区「基础入门」按 `sortOrder` 取前 4 条，webgl「WebGL 入门与绘制」按 `sortOrder` 取前 4 条；某条无缩略图则顺延 |
| 关系网络 | 删除 | 3D 三库里严格匹配的关系图示例为 0 条 |

合计 5 个集合、36 个条目。约束（沿用现有测试，只改数字）：共 5 个集合；总数下限从 40 改为 35；每个 6–8 条；集合内不重复；每条理由非空；图表条目能在对应库的 JSON 里解析到；封面文件存在。新增条目的理由逐条手写。

### 6.3 新增测试

- 沉浸页点击可信徽章展开面板，Esc 关闭。
- `/charts/echarts/area-simple` 落入 NotFound；`/charts` 跳到 `/charts/three`。

## 7. 保留清单（不得改动）

- 依赖：`echarts`、`echarts-gl`、`vue-echarts`、`@antv/g2plot`、`@antv/util`、`@echarts-x/*`。`@antv/g2plot` 下架后没有任何页面会加载它，只留在 `package.json` 里。
- 大屏依赖的公共模块：`src/utils/v-chart.ts`、`src/utils/echarts-theme.ts`、`src/composables/useMapGeoJson.ts`。
- `public/echarts-data/data/asset/geo/china.json`。
- `src/views/bigscreen/` 下的一切。
- `utils/highlighter.ts`、`components/common/code/CodeBlock.vue`、`SourceCodeModal.vue`。

## 8. 旧地址行为

| 地址 | 行为 |
|---|---|
| `/charts` | 跳转到 `/charts/three` |
| `/charts/echarts`、`/charts/antv` | 命中 `ChartLibraryPage` 现有的「未找到该图表库 / 该图表库已被移除」页面态，按钮指向 `/charts/three` |
| `/charts/echarts/:id`、`/charts/antv/:id` | 通用详情路由已删，落入 NotFound 页 |
| sitemap | 构建时重新生成，不再包含这 499 个地址 |

## 9. 文档

| 文件 | 改动 |
|---|---|
| `README.md` | 库列表、示例数、目录说明、「图表渲染双链路」改为单链路、体积数字（构建后实测） |
| `docs/TRUST.md` | Top 100 改 Top 60；分配表去掉 ECharts、AntV 两行；结果数字按实际重算 |
| `NOTICE` | 「Apache ECharts examples and assets」改为库与资产仍在使用的表述；删除「AntV G2Plot examples」一节 |
| `deploy/README.md` | 体积数字如有出入，以构建后实测更新 |
| `scripts/README.md` | 第 3 节补一句：其中三个脚本的作用对象已于 2026-12-06 下架 |
| `.zcode/plans/plan-sess_38457716069809666.md` | 顶部加一条变更说明：P1-2 图表选型顾问、P1-1 MCP 的 `recommend_chart` 工具随本次下架取消 |

## 10. 提交分组与顺序

每组结束时 typecheck、lint、单测必须通过，再进入下一组。因此删除某个模块的组，必须同组改完它的引用方。

| 组 | 内容 |
|---|---|
| G1 数据、注册表与路由入口 | 4.1；5.1；5.4；5.5 中的脚本改动；`counts:sync`；`NotFoundPage` 与 `ChartLibraryPage` 的返回入口；相关测试 |
| G2 示例组件与渲染链 | 4.2、4.3、4.5；5.2 中的 `ChartExampleDetailPage` 与 `ExampleToolbar`；5.3；相关测试 |
| G3 功能收尾 | 5.2 中其余各项（导航下拉、首页、`index.html`、`ChartCard` 注释）；6.1、6.2、6.3 |
| G4 资产 | 4.4 |
| G5 文档 | 第 9 节 |

## 11. 验证

全部在 G5 之后执行：

1. `pnpm typecheck`、`pnpm lint`（0 错误）、`pnpm test` 全过。
2. `pnpm build` 成功。本次必须跑生产构建，它会覆盖现有 `dist/`。
3. `pnpm test:smoke` 全过（`BASE_URL` 指向生产 preview）。
4. `pnpm validate:trust` 输出 60 条；`pnpm eval:search` 输出 30 条。
5. `node scripts/audit-bigscreen.mjs`：22 个大屏零硬错误，证明资产删除没有伤到大屏。
6. 引用清扫：`src/`、`scripts/`、`index.html` 中不再出现 `echarts-thumbs`、`chart-thumbs`、`@/chart-examples/echarts`、`@/chart-examples/antv`、`/charts/echarts`、`/charts/antv`（历史脚本与「已下架」说明文字除外）；`echarts-data` 只剩 `china.json` 一处引用。
7. 旧地址抽查（Playwright）：第 8 节四种地址的行为。
8. 首页与导航在 1280、1440、1920 三档宽度下截图检查，确认下拉移除后布局没有错位。

## 12. 风险

| 风险 | 应对 |
|---|---|
| 删资产误伤大屏 | 只删 4.4 列出的三个目录；`china.json` 保留；验证第 5 步兜底 |
| 保留场景的评估查询其实命中过被删内容 | 执行时重跑评估；不达标的查询逐条报告并说明是改预期还是删除，不静默处理 |
| 详情页大幅简化引入回归 | 沉浸态单测、冒烟的沉浸断言、三库各抽一页实测 |
| 下拉移除后导航布局错位 | 验证第 8 步 |
| 仓库里残留对已删路径的动态引用 | 引用清扫加生产构建双重拦截 |

## 13. 不在本次范围

- 新增大屏模板（另有一轮候选调研在进行）。
- 大屏演示模式（排在本下架之后）。
- 给重新填充的「经营汇报」「教学示例」补检索评估查询。
- 共享资产目录的进一步清理。
- 补回可信徽章到 Top 100。
