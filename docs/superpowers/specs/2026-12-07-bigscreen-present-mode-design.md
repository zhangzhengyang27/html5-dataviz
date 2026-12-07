# 大屏演示模式（单屏放映）设计规格

日期：2026-12-07
状态：已与用户对齐设计，待实施
分支承接：`refactor/delist-echarts-antv`（本特性在其上继续，或按用户指示另行处理）

## 1. 背景与目标

`docs/BIGSCREEN-RESEARCH-2026-12-01.html` 的结论之一是"补壳层与演示模式，而不是继续堆模板"。本站 22 个大屏模板目前的展示形态是带站点 UI 的详情页（返回 / 适配 / 链接 / 全屏按钮、可信徽章、旋转提示），不适合向客户逐个讲解或录屏。

演示模式 = **单屏放映**：以绝对纯净的画面展示一个大屏，隐藏全部站点 UI，键盘切换上一个 / 下一个，单屏可停留任意久。

用户已拍板（交互确认）：

1. 场景 = **单屏放映逐个讲解**（不是展厅轮播；自动轮播被明确砍掉）。
2. 画面 = **绝对纯净**（录屏友好）：无任何常驻叠加信息，交互纯键盘。
3. 结构 = **独立放映路由**（不是详情页 `?present=1` 模式开关；iframe 自嵌方案已排除）。

## 2. 范围

**做**

- 新路由 `/bigscreen/:id/present` + 新页面 `BigScreenPresentPage.vue`
- 详情页按钮组新增「演示」入口
- 键盘状态机：切换 / 全屏 / 退出 / 按需速查浮层
- 浏览器全屏集成

**不做（YAGNI，记录以防止范围蠕变）**

- 自动轮播 / 每屏时长配置（展厅场景被用户排除）
- 常驻角标、进度条、屏名叠加（纯净契约）
- 数字键跳转、遥控器协议、多屏联网同步
- 相邻屏 chunk 预加载（先实测，慢再加）
- 移动端（站点既定 PC-only）

## 3. 详细设计

### 3.1 路由与入口

- `routes.ts` 新增：`path: '/bigscreen/:id/present'`，`name: 'BigScreenPresent'`，
  `meta.hideHeader: true`。页面从 `route.params.id` 读取 id（与详情页同模式，
  不走 props 注入）。
- 入口：`BigScreenDetailPage.vue` 的 Teleport 按钮组（返回 / 适配 / 链接 / 全屏）末尾新增
  「演示」按钮（`ms:slideshow` 图标），点击 `router.push` 到 present 路由并携带当前
  `fit` query。列表页不加入口（保持列表干净）。
- 旧地址行为：`/bigscreen/:id/present` 是全新地址，不存在兼容问题；
  present 路由对非法 id 的处理见 3.6。

### 3.2 放映页纯净契约

`BigScreenPresentPage.vue` 的 DOM **只有屏组件本体**：

- 不渲染站点 header（hideHeader）、Teleport 按钮组、TrustBadge、旋转提示、
  报表模式提示——这些是详情页的所有物，放映页一样都不带。
- 不渲染任何「加载中」可视化：屏组件是懒加载 chunk，切换期间的加载态就是
  `.present-page` 的纯背景色（跟随主题令牌），无 spinner。
- 不渲染「未找到」错误页：id 不在 `bigscreenList` 时直接 `router.replace` 回
  对应详情路由，由详情页展示它现有的未找到状态。
- 屏组件渲染与详情页同一机制：`bigscreenComponentMap[id]` 动态组件 +
  `provide(BIGSCREEN_FIT_KEY, …)`，屏内部自带的缩放 / 滚动行为不变。
- 长报表屏（report 布局，如 mobile-sales-dashboard）保留自然滚动；
  16:9 屏满幅不滚动。判定沿用详情页的 report 布局逻辑。

### 3.3 键盘状态机

`window` 级 `keydown` 监听，仅在放映路由激活期间注册（组件卸载即注销；
`route.name` 守卫兜底）。绑定：

| 键 | 行为 |
| --- | --- |
| `→` | 下一个（bigscreenList 顺序） |
| `←` | 上一个 |
| `F` | 切换浏览器全屏 |
| `Esc` | 退出放映（受 §3.4 全屏状态机约束：全屏中先退全屏） |
| `?` | 显示 / 隐藏快捷键速查浮层 |

- **不循环**：首 / 尾越界按键无反应（讲解场景到头即止）。
- **Space / PageDown / PageUp 不绑定切换**：留给长报表屏的原生滚动；
  16:9 屏上按了也无害。
- 速查浮层：按需出现的极简浮层（键位表），任意按键、点击或 5 秒后自动消失；
  纯净契约不受影响（不按键就不出现）。这是纯键盘交互唯一的信息载体。
- 事件目标守卫：目标元素是 `input`/`textarea`/`contenteditable` 时不拦截
  （防御性；现屏组件无输入框）。
- 大屏内部的键盘交互不受影响：本页只处理上表按键，其余按键不 `preventDefault`。
  `→/←/F/Esc` 会 `preventDefault`（阻断浏览器快捷语义与页面横滚），
  `Space/PgDn/PgUp` 不绑定也不拦截，report 屏的滚轮 / 触控板滚动不受影响。

### 3.4 全屏状态机

- 进入放映：详情页「演示」按钮的点击手势内不可行（路由跳转后手势已消费），
  由放映页 `onMounted` 的 `requestFullscreen()` 承接——浏览器允许该调用的前提
  是"最近一次用户手势"，入口点击 → push → mount 的间隔通常满足；被拒绝则
  静默降级为普通标签放映，不报错。
- `F` 切换全屏（复用详情页同款 `document.fullscreenElement` 判定 +
  `document.documentElement.requestFullscreen()` / `exitFullscreen()`）。
- 全屏与放映**解耦**：用户按系统 Esc 先退了全屏，仍处于放映态（讲解中可能
  临时退全屏调东西）；再按 Esc 才退出放映。
- 退出放映时若仍处于全屏则 `exitFullscreen()`。

### 3.5 fit 模式

完全沿用现有机制：URL `?fit=` 参数优先、本地偏好兜底、
`provide(BIGSCREEN_FIT_KEY)` 注入。放映中无切换 UI（进之前在详情页选好）；
详情页「演示」按钮跳转时携带当前 fit。放映页读取逻辑与详情页共用同一
`fit.ts` 工具（`parseBigScreenFitMode` / `readStoredFitMode`）。

### 3.6 边界与加载

- 非法 id：`router.replace` 到 `BigScreenDetail`（详情页自有未找到态）。
- 切换加载期：纯背景色 + `document.title` 更新为新屏名（`${title} · 放映 - DevCanvas Dataviz`）。
- 直接以 present URL 打开（分享 / 收藏）：等同正常进入；Esc 回详情页。
- 每屏的懒加载失败（chunk 加载错误）：沿用屏组件自身的错误表现，放映页不加
  错误 UI（与纯净契约一致；详情页才是排查入口）。

## 4. 不变契约

- **运行时零外链**：放映页不引入任何新依赖、新字体、新域名请求；冒烟的
  外链断言覆盖 present 路径。
- **`src/views/bigscreen/**` 禁改约束解除范围**：本次只新增
  `BigScreenPresentPage.vue` 与 `routes.ts` 一条记录；`BigScreenDetailPage.vue`
  仅在按钮组加一个按钮（该文件属于既有 lint 覆盖区，不碰其余逻辑）。
- 依赖库零新增。

## 5. 测试

单测（Vitest）：

- 键盘状态机：下一个 / 上一个 / 首尾越界无反应 / F 切全屏（mock Fullscreen API）/
  Esc 退出目标 / `?` 浮层显隐与自动消失。
- 纯净契约：挂载后 DOM 不含 `app-header`、`bigscreen-overlay`、`trust-badge`、
  `bigscreen-control` 等站点 chrome 类名。
- fit 注入：`BIGSCREEN_FIT_KEY` 的值与 URL / 本地偏好一致。
- 非法 id：`router.replace` 指向详情路由。

冒烟（Playwright，dev + 生产 preview）：

- present 路径：进入 → 键盘切下一个（canvas 变化）→ Esc 回详情页；
  全程零外链断言继承。
- 三档宽度（1280 / 1440 / 1920）截图验收 + 录屏路径（无站点 UI 入镜）。

## 6. 风险与取舍

| 风险 | 对策 |
| --- | --- |
| `onMounted` 请求全屏被浏览器拒绝（手势链断裂） | 静默降级；用户可按 F 手动全屏（入口按钮 title 说明） |
| report 屏在放映中滚动的体验 | 滚轮 / 触控板原生滚动，不劫持；文档写明 Space 不用于切换 |
| 屏组件假设了详情页的某些 provide？ | 已核：仅 `BIGSCREEN_FIT_KEY` 一处 provide 消费链；实现时以 grep 复核 |
| 放映路由与详情路由双入口的状态漂移 | fit 读写走同一工具函数；两页互跳都带 fit query |

## 7. 验收清单

1. 详情页「演示」→ 纯净画面 + 自动全屏（允许时）。
2. `→` 切换到下一屏，`←` 回来，首尾越界无反应。
3. `F` 全屏来回；全屏中按系统 Esc 退全屏后仍在放映；再按 Esc 回详情页。
4. `?` 浮层出现并在任意键 / 5 秒后消失；全程不按键时画面无任何叠加。
5. report 屏（mobile-sales-dashboard）放映中可滚动。
6. 非法 id 直接回详情页未找到态。
7. 冒烟与零外链断言全绿；三档宽度无横向滚动。
