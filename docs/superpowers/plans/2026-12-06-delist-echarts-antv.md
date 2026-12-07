# 下架 ECharts / AntV 示例库 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把站点从「5 个示例库 + 22 个大屏」收窄为「three / webgl / cesium 共 835 条 + 22 个大屏」，删除只为 echarts / antv 示例服务的内容、代码与资产，依赖库保留。

**Architecture:** 纯删除与收敛，不引入新模块。数据先行（JSON、注册表、路由入口），再删组件与渲染链并同组收敛其引用方（详情页、工具条），然后做功能收尾（导航、首页、可信面板、场景集合），最后删资产、改文档、跑全量闸门。

**Tech Stack:** Vite 5 · Vue 3.5 · TypeScript strict · Vitest 2（happy-dom）· Playwright（smoke、大屏巡检）。

**Spec:** `docs/superpowers/specs/2026-12-06-delist-echarts-antv-design.md`

## Global Constraints

- 依赖库不动：`echarts`、`echarts-gl`、`vue-echarts`、`@antv/g2plot`、`@antv/util`、`@echarts-x/*` 留在 `package.json`。
- 不动 `src/views/bigscreen/` 下任何文件；不动 `src/utils/v-chart.ts`、`src/utils/echarts-theme.ts`、`src/composables/useMapGeoJson.ts`。
- 保留 `public/echarts-data/data/asset/geo/china.json`。
- 每个任务结束时 `pnpm typecheck`、`pnpm lint`（0 错误）、`pnpm test` 必须通过才能提交。
- 提交一律按文件 `git add`，不用 `git add -A`；提交前用 `git diff --cached --stat` 核对。
- 本机探测 dev / preview 一律用 `http://localhost:<port>`，不用 `127.0.0.1`。
- 纯 PC 站，视觉检查宽度为 1280 / 1440 / 1920。
- 分支：`refactor/delist-echarts-antv`，不推送。

## Review Focus

规格隐含、但容易漏测的五种情况，各自挂到 owning task：

1. 打开旧库首页 `/charts/antv` 应看到「未找到该图表库」，且按钮指向 `/charts/three` 而不是又一个死地址 → Task 2。
2. 搜索「echarts」「antv」「ECharts 堆叠柱状图」应正常显示零结果，不抛错 → Task 2。
3. 没有可信记录的 3D 示例，沉浸页不应渲染可点的徽章按钮 → Task 5。
4. 键盘（Enter / Esc）操作可信面板应与鼠标等价 → Task 5。
5. 删除资产后业务大屏仍能加载 `/echarts-data/data/asset/geo/china.json` → Task 7 的大屏巡检。

---

### Task 1: 数据、注册表与可信数据（G1 前半）

**Files:**
- Delete: `src/data/charts/echarts.json`、`src/data/charts/antv.json`、`src/data/trust/echarts.json`、`src/data/trust/antv.json`
- Modify: `src/config/chartLibraries.ts`、`src/config/chartLibrarySections.ts`、`src/chart-examples/manifest.ts`、`src/data/trust/index.ts`
- Generate: `src/config/chartLibraryCounts.ts`（`pnpm counts:sync`）
- Modify scripts: `scripts/gen-chart-counts.mjs`、`scripts/gen-sitemap.ts`、`scripts/gen-trust.ts`、`scripts/validate-trust.ts`、`scripts/audit-trust.ts`、`scripts/trust-audit-results.json`
- Test: `src/config/__tests__/chartLibraryCounts.test.ts`、`chartLibrarySections.test.ts`、`src/data/charts/__tests__/charts-data.test.ts`、`src/data/trust/__tests__/trust.spec.ts`

**Interfaces:**
- Produces: `CHART_LIBRARIES` 恰为 `['three', 'webgl', 'cesium']`；`CHART_LIBRARY_COUNTS` 为 `{ three: 400, threeWebgpu: 100, threeCourse: 105, threeXr: 20, webgl: 150, cesium: 60 }`；`TRUST_RECORDS.length === 60`；`ChartLibraryDef` 不再有 `nav` 字段。

- [ ] **Step 1: 先改测试到目标口径（RED）**

`chartLibraryCounts.test.ts`：`PUBLIC_TOTAL = 1332` → `835`。
`charts-data.test.ts`：`FILES` 去掉 echarts、antv 两行；manifest 的 import 与展开去掉 `echartsLocalManifest`、`antvLocalManifest`；用例名与断言改为：

```ts
it('总数为 835（three 625 + webgl 150 + cesium 60）', () => {
  expect(FILES.reduce((sum, f) => sum + f.data.length, 0)).toBe(835)
})
```

`chartLibrarySections.test.ts`：去掉 antv 的 import 与登记，只保留仍有分区的库。
`trust.spec.ts`：`toHaveLength(100)` → `60`，唯一 key 数 `100` → `60`；`verifiedCount('echarts')` → `verifiedCount('three')` 为 `20`；「在分页前过滤」用例改用 three 数据，`verified.pagination.total` 取 `verifiedCount('three')` 的实际值；「未收录示例」用例改用 three。

- [ ] **Step 2: 跑这四个测试文件，确认因数据仍是旧值而失败**

Run: `pnpm vitest run src/config/__tests__/chartLibraryCounts.test.ts src/config/__tests__/chartLibrarySections.test.ts src/data/charts/__tests__/charts-data.test.ts src/data/trust/__tests__/trust.spec.ts`
Expected: FAIL（总数、集合长度对不上）

- [ ] **Step 3: 删数据与注册项**

```bash
git rm -q src/data/charts/echarts.json src/data/charts/antv.json src/data/trust/echarts.json src/data/trust/antv.json
```

`chartLibraries.ts`：删除 echarts、antv 两个对象；接口里删除 `nav?: 'dropdown' | 'standalone'` 及其注释；three / webgl / cesium 三项各删 `nav: 'standalone',` 一行。
`chartLibrarySections.ts`：删除 `echarts` 与 `antv` 两个键。
`manifest.ts`：删除 `echartsLocalManifest`、`antvLocalManifest` 两个数组及其导出，`LOCAL_LIBRARY_MANIFESTS` 只登记 three / webgl / cesium。
`src/data/trust/index.ts`：删除 echarts、antv 的 import 与 `RAW` 登记两行，注释「Top 100」→「Top 60」。

- [ ] **Step 4: 脚本同步**

`gen-chart-counts.mjs` 第 21 行：`const libs = ['three', 'webgl', 'cesium']`；文件头注释去掉 echarts/antv 的说明。
`gen-sitemap.ts` 第 15 行：`const LIBRARIES = ['three', 'webgl', 'cesium'] as const`。
`validate-trust.ts` 第 26 行：`for (const library of ['three', 'webgl', 'cesium']) {`。
`audit-trust.ts` 第 20、67、68 行：`Library` 类型与循环去掉 `'echarts' | 'antv'`；计数表达式改为 `library === 'three' ? 20 : 15`。
`gen-trust.ts`：`libraryMeta` 删除 echarts、antv 两项。
`trust-audit-results.json`：删除 `library` 为 `echarts` 或 `antv` 的 40 条记录（用 node 过滤后写回，保持两空格缩进与末尾换行）。

- [ ] **Step 5: 重新生成计数并验证（GREEN）**

Run: `pnpm counts:sync && cat src/config/chartLibraryCounts.ts`
Expected: 文件头注释不变，内容为

```ts
export const CHART_LIBRARY_COUNTS: Record<string, number> = {
  three: 400,
  threeWebgpu: 100,
  threeCourse: 105,
  threeXr: 20,
  webgl: 150,
  cesium: 60,
}
```

Run: `pnpm validate:trust`
Expected: `validate-trust: 60 条记录，字段与 id 均有效`

Run: `pnpm vitest run src/config/__tests__/chartLibraryCounts.test.ts src/config/__tests__/chartLibrarySections.test.ts src/data/charts/__tests__/charts-data.test.ts src/data/trust/__tests__/trust.spec.ts`
Expected: PASS

- [ ] **Step 6: 全量闸门**

Run: `pnpm typecheck && pnpm lint && pnpm test`
Expected: typecheck 0 错；lint 0 error；其余测试若因 echarts / antv 数据消失而失败，记录失败文件，它们归 Task 2 / Task 3 处理。本任务只提交当轮已经变绿的部分。

- [ ] **Step 7: Commit**

```bash
git add src/config/chartLibraries.ts src/config/chartLibrarySections.ts src/config/chartLibraryCounts.ts src/chart-examples/manifest.ts src/data/trust/index.ts scripts/gen-chart-counts.mjs scripts/gen-sitemap.ts scripts/gen-trust.ts scripts/validate-trust.ts scripts/audit-trust.ts scripts/trust-audit-results.json src/config/__tests__/chartLibraryCounts.test.ts src/config/__tests__/chartLibrarySections.test.ts src/data/charts/__tests__/charts-data.test.ts src/data/trust/__tests__/trust.spec.ts
git commit -m "refactor(data): 下架 echarts/antv 示例数据与注册表"
```

（`git rm` 的四个数据文件已在暂存区，随本次提交一起进入。）

---

### Task 2: API、搜索、路由与入口（G1 后半）

**Files:**
- Modify: `src/api/chart-examples.ts`、`src/api/search/groups.ts`、`src/api/search/score.ts`、`src/api/search/index.ts`、`src/data/search/synonyms.ts`、`src/data/search/eval-queries.json`、`src/router/routes.ts`、`src/views/NotFoundPage.vue`、`src/views/ChartLibraryPage.vue`、`scripts/smoke.mjs`（仅页面清单）
- Test: `src/api/__tests__/chart-examples.test.ts`、`src/api/search/__tests__/search.spec.ts`、`src/router/__tests__/routes.immersive.test.ts`、`src/views/__tests__/NotFoundPage.test.ts`、`src/views/__tests__/ChartLibraryPage.pagination.test.ts`、`src/composables/__tests__/useListFilter.test.ts`
- Delete: `src/views/__tests__/ChartExampleDetailPage.breadcrumb.test.ts`

**Interfaces:**
- Consumes: Task 1 的 `CHART_LIBRARIES`。
- Produces: 路由表不再有 `/charts/:library/:id`；`/charts` 重定向到 `/charts/three`；`CHART_GROUP_ORDER = ['three', 'webgl', 'cesium']`；`LIBRARY_ORDER = ['bigscreen', 'three', 'webgl', 'cesium']`。

- [ ] **Step 1: 写失败测试（RED）**

`routes.immersive.test.ts` 把「echarts/antv 详情仍走通用记录」用例替换为：

```ts
it('已下架库的详情地址落入 NotFound', async () => {
  const hit = await resolveAt('/charts/echarts/area-simple')
  expect(hit.name).toBe('NotFound')
})

it('/charts 默认进入 three 库', async () => {
  const hit = await resolveAt('/charts')
  expect(hit.name).toBe('ChartLibraryThree') // 以路由表里 three 列表记录的实际 name 为准
  expect(hit.path).toBe('/charts/three')
})
```

`search.spec.ts` 新增：

```ts
it('搜索已下架的库不抛错并返回零结果', () => {
  for (const q of ['echarts', 'antv', 'ECharts 堆叠柱状图']) {
    const result = searchCharts({ keyword: q, limit: 10 })
    expect(result.total).toBe(0)
  }
})
```

（`searchCharts` 的参数名以该测试文件现有调用为准。）

`chart-examples.test.ts`：`toBe(257)` → `toBe(625)`；`library: 'antv'` 的用例改用 `'webgl'`。
`NotFoundPage.test.ts`：按钮目标 `/charts/echarts` → `/charts/three`。
`useListFilter.test.ts`、`ChartLibraryPage.pagination.test.ts`：夹具里的 echarts / antv 库名换成 three / webgl。

- [ ] **Step 2: 跑这些测试，确认失败**

Run: `pnpm vitest run src/router/__tests__/routes.immersive.test.ts src/api/search/__tests__/search.spec.ts src/api/__tests__/chart-examples.test.ts src/views/__tests__/NotFoundPage.test.ts src/composables/__tests__/useListFilter.test.ts src/views/__tests__/ChartLibraryPage.pagination.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现**

`routes.ts`：`redirect: { path: '/charts/echarts' }` → `{ path: '/charts/three' }`；删除 `path: '/charts/:library/:id'` 整条记录及其注释。
`chart-examples.ts`：删除 echarts、antv 两个懒加载登记；省略 library 时的扫描顺序改为 three → webgl → cesium；文件头注释的库白名单同步。
`groups.ts`：`CHART_GROUP_ORDER` 与分组标签去掉 echarts、antv。
`score.ts`：`LIBRARY_ORDER = ['bigscreen', 'three', 'webgl', 'cesium']`，注释去掉「避免被 AntV 压住」。
`index.ts`：注释「22 条大屏 + 1,332 条」→「22 条大屏 + 835 条」。
`synonyms.ts`：删除 `libraries` 只含 `echarts` 或 `antv` 的条目（如 `id: 'antv'` 一组）。
`eval-queries.json`：只留 `scenario` 为「监控大屏」「地理态势」「3D展示」的 30 条；`description` 改为「3 个任务场景 × 10 条查询」。
`NotFoundPage.vue` 第 17 行：`router.push('/charts/echarts')` → `router.push('/charts/three')`；按钮文案同步。
`ChartLibraryPage.vue`：库不存在页面态的按钮改为「浏览 Three.js 示例」并 `router.push('/charts/three')`；第 91 行起的 echarts / antv 图标映射去掉这两个库的专属项。
`smoke.mjs`：`PAGES` 删除 `/charts/echarts`、`/charts/antv` 两行。

- [ ] **Step 4: 跑测试到绿**

Run: 同 Step 2。
Expected: PASS

- [ ] **Step 5: 评估集回归**

Run: `pnpm eval:search`
Expected: `queries: 30`、`top10Rate: 1`、`zeroRate: 0`。若有查询不达标，逐条记录（查询、失败原因、处置），不静默删除。

- [ ] **Step 6: 全量闸门 + Commit**

Run: `pnpm typecheck && pnpm lint && pnpm test`
Expected: 除 Task 3 负责的文件外全绿。

```bash
git add src/api/chart-examples.ts src/api/search/groups.ts src/api/search/score.ts src/api/search/index.ts src/data/search/synonyms.ts src/data/search/eval-queries.json src/router/routes.ts src/views/NotFoundPage.vue src/views/ChartLibraryPage.vue scripts/smoke.mjs src/api/__tests__/chart-examples.test.ts src/api/search/__tests__/search.spec.ts src/router/__tests__/routes.immersive.test.ts src/views/__tests__/NotFoundPage.test.ts src/composables/__tests__/useListFilter.test.ts src/views/__tests__/ChartLibraryPage.pagination.test.ts
git commit -m "refactor(routes): 图表库入口收敛到三个 3D 库"
```

---

### Task 3: 删除示例组件与渲染链，收敛详情页与工具条（G2）

**Files:**
- Delete: `src/chart-examples/echarts/`、`src/chart-examples/antv/`、`src/chart-examples/EChartDemo.vue`、`src/chart-examples/loadScript.ts`、`src/chart-examples/__tests__/EChartDemo.test.ts`、`src/chart-examples/__tests__/fallback-shims.test.ts`
- Delete: `src/components/chart-examples/ChartExampleRenderer.vue`、`VueSfcRenderer.vue`、`DataSwapDialog.vue` 及 `src/components/chart-examples/__tests__/` 下对应的测试
- Delete: `src/utils/echartsData.ts`、`antvData.ts`、`parseTabular.ts`、`sfc-modules.ts`、`sfcRuntime.ts`、`sfc-typescript.ts` 及 `src/utils/__tests__/` 下 `antvData.spec.ts`、`echartsData.spec.ts`、`parseTabular.spec.ts`
- Modify: `src/views/ChartExampleDetailPage.vue`、`src/components/chart-examples/ExampleToolbar.vue`、`src/utils/exportChart.ts`、`src/composables/useTelemetry.ts`、`src/composables/useLocalExample.ts`（注释）、`src/types/chart-examples.ts`、`tsconfig.json`、`vite.config.ts`、`scripts/smoke.mjs`
- Test: `src/views/__tests__/ChartExampleDetailPage.immersive.test.ts`、`src/utils/__tests__/exportChart.spec.ts`、`src/utils/__tests__/telemetryBuffer.spec.ts`

**Interfaces:**
- Produces: `ChartExampleDetailPage` 只渲染沉浸态；`ExampleToolbar` 无 `immersive` prop，只有「截图」「源码」两个按钮（选择器 `.tb button.tb__btn[title="查看源码"]`、`.tb button.tb__btn[title="导出当前画面"]`）。

- [ ] **Step 1: 改测试（RED）**

`ChartExampleDetailPage.immersive.test.ts`：删除 echarts 用例；工具条按钮断言的选择器去掉 `.tb--immersive`。
`exportChart.spec.ts`、`telemetryBuffer.spec.ts`：去掉 `data_swap`、`theme_change` 相关断言。

- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm vitest run src/views/__tests__/ChartExampleDetailPage.immersive.test.ts src/utils/__tests__/exportChart.spec.ts src/utils/__tests__/telemetryBuffer.spec.ts`
Expected: FAIL

- [ ] **Step 3: 删除文件**

```bash
git rm -rq src/chart-examples/echarts src/chart-examples/antv src/chart-examples/EChartDemo.vue src/chart-examples/loadScript.ts src/chart-examples/__tests__/EChartDemo.test.ts src/chart-examples/__tests__/fallback-shims.test.ts
git rm -rq src/components/chart-examples/ChartExampleRenderer.vue src/components/chart-examples/VueSfcRenderer.vue src/components/chart-examples/DataSwapDialog.vue src/components/chart-examples/__tests__/ChartExampleRenderer.test.ts src/components/chart-examples/__tests__/VueSfcRenderer.test.ts
git rm -rq src/utils/echartsData.ts src/utils/antvData.ts src/utils/parseTabular.ts src/utils/sfc-modules.ts src/utils/sfcRuntime.ts src/utils/sfc-typescript.ts src/utils/__tests__/antvData.spec.ts src/utils/__tests__/echartsData.spec.ts src/utils/__tests__/parseTabular.spec.ts
```

- [ ] **Step 4: 收敛引用方**

`ChartExampleDetailPage.vue`：删除 `ChartExampleRenderer` 导入与挂载、`!immersive` 的骨架屏 / `detail-header` / 面包屑 / `TrustPanel` 原挂载点 / 非沉浸工具条；`IMMERSIVE_LIBRARIES`、`immersive`、`headerVisible` 及 `detail-page--header-visible` 分支整体移除（三个库都是沉浸态，`meta.hideHeader` 恒为 true）；对应 scoped 样式一并删除。
`ExampleToolbar.vue`：删除换数据、配色、重置、`immersive` 相关的 props、状态、函数与模板分支，只保留截图与源码。
`exportChart.ts`：删除 antv 分支与注释里的 AntV。
`useTelemetry.ts`：删除 `data_swap`、`theme_change` 事件及字段。
`useLocalExample.ts` 第 27 行注释去掉 antv。
`chart-examples.ts` 类型：删除 `optionCode`、`componentCode` 两个字段（先全局 grep 确认除已删文件外无人读取）。
`tsconfig.json`：删除 `exclude` 中两条 fallback 路径。
`vite.config.ts` 第 63 行：删除 `@antv` 的 chunk 规则。
`smoke.mjs`：删除「详情页精简态 + 本地源码弹窗」与「GL globe」两段断言；沉浸页列表加入 `/charts/cesium/autoRotate`。

- [ ] **Step 5: 跑测试到绿**

Run: `pnpm typecheck && pnpm lint && pnpm test`
Expected: 全绿。

- [ ] **Step 6: Commit**

```bash
git add -u src scripts tsconfig.json vite.config.ts
git diff --cached --stat   # 核对：只有本任务列出的文件
git commit -m "refactor(chart-examples): 删除 echarts/antv 示例组件与兜底渲染链"
```

---

### Task 4: 导航与首页（G3 前半）

**Files:**
- Modify: `src/components/layout/AppHeader.vue`、`src/views/DataVisualizationHomePage.vue`、`index.html`、`src/views/chart-library/ChartCard.vue`（仅注释）
- Test: `src/components/layout/__tests__/AppHeader.nav.test.ts`、`src/views/__tests__/DataVisualizationHomePage.navigation.test.ts`

- [ ] **Step 1: 改测试（RED）**

`AppHeader.nav.test.ts`：删除「下拉只含 2D 图表库」用例，改为：

```ts
it('三个 3D 库都是顶级导航项，没有下拉', () => {
  const items = wrapper.findAll('.app-header__nav-item')
  expect(items).toHaveLength(3)
  expect(wrapper.find('.app-header__lib-dropdown').exists()).toBe(false)
})
```

高亮互斥用例保留，把 `/charts/echarts/area-simple` 换成 `/charts/webgl/1-刷底色`。
`DataVisualizationHomePage.navigation.test.ts`：库卡片断言从 5 库改 3 库，示例总数断言为 `835`。

- [ ] **Step 2 / 4: 红绿循环**

Run: `pnpm vitest run src/components/layout/__tests__/AppHeader.nav.test.ts src/views/__tests__/DataVisualizationHomePage.navigation.test.ts`

- [ ] **Step 3: 实现**

`AppHeader.vue`：删除 `dropdownLibs` / `libMenuOpen` / 外点关闭监听 / `afterEach` 收起 / `.app-header__lib-dropdown` 模板与样式；三个库直接走原 standalone 渲染分支；`LIB_ICONS` 去掉 echarts、antv。
`DataVisualizationHomePage.vue`：第 27 行起的库元信息删两项；第 77 行总数表达式改三库之和；第 230 行版权行去掉 `ECharts、AntV、`。
`index.html` 第 11、21、35 行：描述改为「Three.js、WebGL / 图形学、Cesium 与大屏模板的本地化示例库」，`1332 个示例` → `835 个示例`。
`ChartCard.vue` 第 124 行注释改为说明 `object-fit: cover` 是为横幅缩略图不留白边。

- [ ] **Step 5: 闸门 + Commit**

Run: `pnpm typecheck && pnpm lint && pnpm test`

```bash
git add src/components/layout/AppHeader.vue src/views/DataVisualizationHomePage.vue index.html src/views/chart-library/ChartCard.vue src/components/layout/__tests__/AppHeader.nav.test.ts src/views/__tests__/DataVisualizationHomePage.navigation.test.ts
git commit -m "refactor(nav): 图表库下拉移除，三个 3D 库并列"
```

---

### Task 5: 可信面板点徽章展开（G3）

**Files:**
- Modify: `src/views/ChartExampleDetailPage.vue`
- Test: `src/views/__tests__/ChartExampleDetailPage.trust.test.ts`（新建）

**Interfaces:**
- Produces: 沉浸页右上角 `button.immersive-trust-toggle[aria-expanded]`，内含 `TrustBadge`；展开后出现 `.immersive-trust-panel`，内含 `TrustPanel`。

- [ ] **Step 1: 写失败测试**

```ts
import { describe, it, expect } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

describe('沉浸页可信面板', () => {
  it('有可信记录时徽章可点，点击展开面板，Esc 关闭', async () => {
    const wrapper = mountDetail({ library: 'cesium', id: 'autoRotate' }) // 复用 immersive 测试的挂载辅助
    await flushPromises()
    const toggle = wrapper.find('button.immersive-trust-toggle')
    expect(toggle.exists()).toBe(true)
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('.immersive-trust-panel').exists()).toBe(false)
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('.immersive-trust-panel').exists()).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(wrapper.find('.immersive-trust-panel').exists()).toBe(false)
  })

  it('没有可信记录时不渲染可点的徽章', async () => {
    const wrapper = mountDetail({ library: 'three', id: '__no_trust_record__' }) // 取一条不在 trust/three.json 的 id
    await flushPromises()
    expect(wrapper.find('button.immersive-trust-toggle').exists()).toBe(false)
  })
})
```

- [ ] **Step 2: 确认失败**

Run: `pnpm vitest run src/views/__tests__/ChartExampleDetailPage.trust.test.ts`
Expected: FAIL（找不到 `button.immersive-trust-toggle`）

- [ ] **Step 3: 实现**

`ChartExampleDetailPage.vue` script 增加：

```ts
const trustOpen = ref(false)
const trustToggleEl = ref<HTMLButtonElement | null>(null)
function toggleTrust() {
  trustOpen.value = !trustOpen.value
}
function closeTrust(e: Event) {
  if (!(e.target as HTMLElement).closest('.immersive-trust, .immersive-trust-panel')) trustOpen.value = false
}
function onTrustKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && trustOpen.value) {
    trustOpen.value = false
    trustToggleEl.value?.focus()
  }
}
onMounted(() => {
  document.addEventListener('click', closeTrust)
  document.addEventListener('keydown', onTrustKeydown)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', closeTrust)
  document.removeEventListener('keydown', onTrustKeydown)
})
watch(() => route.fullPath, () => { trustOpen.value = false })
```

模板把原 `<TrustBadge class="immersive-trust" …>` 替换为：

```html
<div v-if="trust" class="immersive-trust">
  <button
    ref="trustToggleEl"
    class="immersive-trust-toggle"
    type="button"
    :aria-expanded="trustOpen"
    aria-haspopup="true"
    @click="toggleTrust"
  >
    <TrustBadge :record="trust" size="md" overlay />
  </button>
  <TrustPanel v-if="trustOpen" class="immersive-trust-panel" :record="trust" />
</div>
```

`.immersive-trust` 沿用原 `.immersive-trust` 的定位样式；`.immersive-trust-toggle` 去掉按钮默认外观（`border: 0; padding: 0; background: none; cursor: pointer; display: block`）；`.immersive-trust-panel` 绝对定位在徽章下方，`top: 100%; right: 0; margin-top: 8px; width: min(360px, calc(100vw - 32px))`。不使用 `<Transition>`。

- [ ] **Step 4 / 5: 绿 + 闸门 + Commit**

Run: `pnpm vitest run src/views/__tests__/ChartExampleDetailPage.trust.test.ts && pnpm typecheck && pnpm lint && pnpm test`

```bash
git add src/views/ChartExampleDetailPage.vue src/views/__tests__/ChartExampleDetailPage.trust.test.ts
git commit -m "feat(detail): 沉浸页可信徽章可点击展开面板"
```

---

### Task 6: 场景集合重建（G3）

**Files:**
- Modify: `src/data/collections.ts`
- Test: `src/data/__tests__/collections.spec.ts`

- [ ] **Step 1: 改测试（RED）**

```ts
it('包含 5 个集合、35+ 个条目', () => {
  expect(COLLECTIONS).toHaveLength(5)
  expect(COLLECTIONS.map((c) => c.id)).toEqual(['monitoring', 'business', 'geo', 'showcase3d', 'teaching']) // 以现有 id 为准，去掉关系网络
  // total >= 35
})
```

`LIBRARIES` 常量改为 `['three', 'webgl', 'cesium']`。

- [ ] **Step 2: 确认失败**

Run: `pnpm vitest run src/data/__tests__/collections.spec.ts`

- [ ] **Step 3: 重写集合条目**

- 经营汇报：7 个大屏 `report-dashboard`、`sales-analysis`、`echarts-vision`、`data-analysis-template`、`bank-data-viz`、`dashboard`、`mobile-sales-dashboard`，理由按各屏 description 手写一句。
- 教学示例：three 课程「基础入门」`sortOrder` 前 4 条（`tank`、`universe`、`2-GuiDebug`、`3-BufferGeometry`）+ webgl「WebGL 入门与绘制」前 4 条（`1-刷底色`、`3-多姿多彩的画布`、`1-js改变点位`、`10-绘制圆点`）；理由按标题与 tags 手写。
- 地理态势：删 `echarts.effectScatter-bmap`、`echarts.geo-svg-map`，加 `webgl.b-globe`。
- 3D 展示：`echarts.gl-animating-contour-on-globe` 换成 `three.pointsEarth`。
- 关系网络：整段删除。

- [ ] **Step 4 / 5: 绿 + 闸门 + Commit**

Run: `pnpm vitest run src/data/__tests__/collections.spec.ts && pnpm typecheck && pnpm lint && pnpm test`

```bash
git add src/data/collections.ts src/data/__tests__/collections.spec.ts
git commit -m "refactor(collections): 场景集合改为 5 个，用大屏与 3D 课程重填"
```

---

### Task 7: 删除资产并巡检大屏（G4）

**Files:**
- Delete: `public/echarts-thumbs/`、`public/chart-thumbs/`、`public/echarts-data/`（保留 `data/asset/geo/china.json`）

- [ ] **Step 1: 删除**

```bash
git rm -rq public/echarts-thumbs public/chart-thumbs
git ls-files public/echarts-data | grep -v 'data/asset/geo/china.json' | tr '\n' '\0' | xargs -0 git rm -q --
git status --short public/echarts-data | head   # 应只剩 china.json，且无未跟踪残留
find public/echarts-data -type f ! -name china.json -print -delete   # 清掉未被 git 跟踪的残留
```

- [ ] **Step 2: 引用清扫**

Run: `grep -rnE "echarts-thumbs|chart-thumbs|echarts-data" src scripts index.html | grep -v -E "^scripts/(sweep-fallback|slim-chart-json|repair-antv-fallback)\.mjs"`
Expected: 只剩 `src/views/bigscreen/business/BusinessDashboardPage.vue` 的 `/echarts-data/data/asset/geo/china.json` 一处。

- [ ] **Step 3: 大屏巡检**

Run: `node scripts/audit-bigscreen.mjs`
Expected: 22/22 屏硬信号为零，`business-dashboard` 无 404。

- [ ] **Step 4: Commit**

```bash
git commit -m "chore(assets): 删除 echarts/antv 示例缩略图与数据资产" 
```

（`git rm` 已在暂存区；提交前 `git diff --cached --stat | tail -1` 记录文件数与体积。）

---

### Task 8: 文档与全量闸门（G5）

**Files:**
- Modify: `README.md`、`docs/TRUST.md`、`NOTICE`、`deploy/README.md`、`scripts/README.md`、`.zcode/plans/plan-sess_38457716069809666.md`

- [ ] **Step 1: 改文档**

`README.md`：第 3 行「5 个可视化库、1,332」→「3 个 3D 示例库、835」；第 19 行「Top 100」→「Top 60」；第 33 行目录注释；第 53 行「图表渲染双链路」改为「本地 SFC 单链路（`useLocalExample`）」；第 54 行库列表改为三个库并注明 echarts/antv 示例已于 2026-12-06 下架、依赖库保留；第 59 行「Top 100」→「Top 60」；第 64 行体积按构建实测。
`docs/TRUST.md`：Top 100 → Top 60；分配表删 ECharts、AntV 两行；「当前结果」按 `src/data/trust/*.json` 实际统计重写（命令：`node -e` 统计 runtimeStatus）。
`NOTICE`：「Apache ECharts examples and assets」改为「Apache ECharts (library and map assets)」；删除「AntV G2Plot examples」四行。
`deploy/README.md`：体积数字与构建实测不一致则更新。
`scripts/README.md` 第 3 节末尾补一句：其中 `sweep-fallback.mjs`、`slim-chart-json.mjs`、`repair-antv-fallback.mjs` 的作用对象已于 2026-12-06 下架。
`.zcode/plans/plan-sess_38457716069809666.md` 顶部加变更说明：P1-2 图表选型顾问、P1-1 MCP 的 `recommend_chart` 随 2026-12-06 下架 echarts/antv 示例取消。

- [ ] **Step 2: 生产构建**

Run: `pnpm build`
Expected: exit 0。记录 `du -sh public dist` 与 `ls dist/assets | grep -c antv`（应为 0）。

- [ ] **Step 3: preview 冒烟**

```bash
pkill -f "vite preview" || true
pnpm preview --port 4173 --strictPort > /tmp/dataviz-verify/preview.log 2>&1 &
for i in $(seq 1 30); do curl -sf --noproxy '*' http://localhost:4173/ > /dev/null && break; sleep 1; done
BASE_URL=http://localhost:4173 pnpm test:smoke
```

Expected: `冒烟全部通过`。

- [ ] **Step 4: 其余闸门**

Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm validate:trust && pnpm eval:search && pnpm assets:audit`
Expected: typecheck 0 错；lint 0 error；validate 60 条；eval 30 条全过；assets:audit 的疑似无引用清单作为后续候选记录，不自动删除。

- [ ] **Step 5: 旧地址与视觉抽查（Playwright）**

用 `/tmp/dataviz-verify/` 下的一次性脚本访问生产 preview：
- `/charts` → 地址栏为 `/charts/three`
- `/charts/echarts`、`/charts/antv` → 可见「未找到该图表库」，按钮 href/跳转目标为 `/charts/three`
- `/charts/echarts/area-simple` → 可见 404 页
- 首页在 1280 / 1440 / 1920 三档宽度：无横向滚动条，导航三项可见，示例总数显示 835
- three / webgl / cesium 各抽一条详情：canvas 存在、`pageerror` 为空、可信徽章可点开

- [ ] **Step 6: Commit**

```bash
git add README.md docs/TRUST.md NOTICE deploy/README.md scripts/README.md
git commit -m "docs: 同步下架 echarts/antv 示例后的口径"
```

（`.zcode/plans/` 下的计划文件未纳入版本管理，只改不提交。）

---

## Self-Review 记录

- 规格覆盖：第 3 节终态由 Task 1–8 共同达成；4.1→Task 1；4.2–4.5→Task 3；4.4→Task 7；5.1→Task 1–2；5.2→Task 2–5；5.3→Task 3；5.4→Task 3；5.5→Task 1–3；6.1→Task 5；6.2→Task 6；6.3→Task 2、5；第 8 节→Task 2 + Task 8 抽查；第 9 节→Task 8；第 10 节分组与任务顺序一致。
- Review Focus 五条各有归属任务。
- 与规格的一处差异：`ChartExampleDetailPage.breadcrumb.test.ts` 在 Task 2（随数据消失）而不是 Task 3 删除，理由是保证 Task 2 结束时测试全绿。
