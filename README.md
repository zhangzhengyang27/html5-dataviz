# DevCanvas Dataviz

数据可视化站点（纯前端静态版）：5 个可视化库、1,332 个图表示例 + 22 个大屏模板。
技术栈：Vite 5 · Vue 3.5 · TypeScript strict · Tailwind 4 · Element Plus（按需）· Pinia · vue-router。

## 快速开始

```bash
pnpm install
pnpm dev          # 开发服务器（端口 5566）
pnpm build        # 生产构建
pnpm preview      # 预览构建产物
pnpm lint         # ESLint
pnpm typecheck    # vue-tsc 类型检查（CI 阻塞项）
pnpm test         # Vitest 单元测试
pnpm test:smoke   # Playwright 冒烟（需先起 dev/preview，BASE_URL 指定地址）
pnpm counts:sync  # 重新统计各图表库示例数，写入 src/config
pnpm eval:search  # 检索评估集（60 条），输出 top10Rate / zeroRate / p95
pnpm validate:trust  # 校验 Top 100 可信徽章数据
SITE_URL=https://your-domain pnpm build  # 生成绝对地址 sitemap.xml（不设则跳过）
pnpm sitemap     # 单独生成 sitemap；需 SITE_URL
```

## 目录结构

```
├── docs/                    # 项目文档（可信徽章 / 迁移手册）
├── public/                  # 静态资产（缩略图 webp / echarts 数据集 / GeoJSON / 大屏资产）
├── scripts/                 # 工具脚本（smoke.mjs 冒烟、gen-thumbs-webp.mjs 缩略图转换）
└── src/
    ├── api/                 # 图表示例静态访问层（内存筛选/分页/搜索，语义对齐原后端）
    ├── assets/              # 全局样式（main.css 设计令牌）、地图 GeoJSON
    ├── chart-examples/      # 1,332 个本地图表 SFC（ECharts/AntV/Three/WebGL/Cesium，manifest 索引）
    ├── components/
    │   ├── chart-examples/  # 图表渲染链（Renderer / SFC 沙箱 / 源码弹窗）
    │   ├── common/          # 通用 UI（按钮/图标/输入框/分类 chips/代码块）
    │   ├── datav/           # 大屏通用组件（缩放容器/边框/计数/滚动表格等）
    │   └── layout/          # 布局（头部/分页/空态/骨架屏/树侧栏/搜索栏）
    ├── composables/         # 组合式函数（主题/筛选/分页/请求竞态/复制/toast 等）
    ├── config/              # 大屏清单与令牌、仪表盘主题
    ├── data/charts/         # 图表示例元数据 JSON（按库拆分，懒加载）
    ├── router/              # 路由表（routes.ts）与实例（index.ts）
    ├── stores/              # Pinia（报表大屏静态数据）
    ├── types/               # 类型定义（chart-examples / ui / datav / amap）
    ├── utils/               # SFC 运行时沙箱、Shiki 高亮、echarts 主题、工具函数
    └── views/
        ├── bigscreen/       # 全部 22 个大屏（含 business/report/dashboard 三个业务大屏）
        └── *.vue            # 顶层页面（首页/图表库/示例详情/404）
```

## 关键约定

- **图表渲染双链路**：本地 SFC 优先（`chart-examples/` 直接挂载，EChartDemo 内置 v-chart）；JSON 数据回退到 `ChartExampleRenderer`（optionCode 求值）或 SFC 运行时沙箱编译。
- **五个库**：ECharts（257）、AntV（240）、Three.js（625）、WebGL（150）、Cesium（60）；apexcharts/chartjs/d3 已于 2026-10 删除（渲染器从未实现、数据残缺，git 历史可找回）。
- **运行时零外链**：字体/图标/monaco/GeoJSON/图片全部本地化（内网部署硬前提）；smoke 会断言任意跨 origin 请求为 0。字体为 Inter/Space Grotesk/JetBrains Mono 的 Latin 子集（SIL OFL），位于 `public/fonts/`，许可见 `public/fonts/NOTICE.md` 与 `OFL.txt`。
- **Element Plus 按需**：统一用 `AppButton`/`AppInput` 等封装，单组件从 `element-plus/es/components/*` 深导入；`vite.config.ts` 不把 element-plus 整包塞进入口 vendor。
- **大屏缩放**：统一使用 `components/datav/DatavContainer`（1920×1080 基准 transform scale）。
- **主题**：`useTheme` 提供暗/亮切换（头部按钮），RGB 变量令牌定义在 `assets/main.css`。
- **可信徽章**：Top 100 示例有自动冒烟结论，列表与详情页可查；口径与限制见 `docs/TRUST.md`。未审计示例不显示徽章。
- **迁移存量豁免**：`src/views/bigscreen/**`（除 business/report/dashboard）与 `src/chart-examples/**` 为脚本生成或遗留实现，eslint 豁免、逐步治理中。

## 部署

静态站点：`pnpm build` 后将 `dist/` 交由任意静态服务器托管（无后端依赖）。产物含按需 chunk（图表库 JSON、echarts/three/antv vendor、大屏逐屏分包）。完整示例资产约 1.0 GB（GLB/HDR/贴图/JSON 语料），只影响静态托管体积，不计入首页 JS。若单次全量上传太慢，可用 `pnpm build:split` 把应用壳与约 850 MB 大资产拆成两个发布单元，仍保持同源访问；步骤见 `deploy/README.md` 与 `deploy/nginx.conf.example`。

SEO：`favicon.ico`、`apple-touch-icon.png`、`og-cover.png` 与 OG/Twitter meta 已内置；`robots.txt` 随构建复制。sitemap 需要部署域名，构建时用 `SITE_URL` 注入，未配置时不会生成假地址。

## 许可

原创代码以 **MIT** 许可发布，全文见 [`LICENSE`](./LICENSE)。图表示例、示例数据与静态资产来自 ECharts、AntV、three.js、CesiumJS 等上游项目，继续遵循各自许可；再分发时请保留上游署名与许可声明，详见 [`NOTICE`](./NOTICE)。MIT 许可不覆盖这些第三方内容。
