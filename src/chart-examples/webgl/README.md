# webgl / graphics 示例库（迁移自 curio）

本目录是「WebGL / 图形学」示例库（`/charts/webgl`，独立顶级导航），2026-10-06 从 curio 项目
四源整体迁入 **325 条**：webgl 134（kaikeba 8 章 + study 4 章教学序列）+ graphics 109（ogl
渲染栈 + 数据可视化专题）+ mygrapics 80（创作编码专题）+ city-realtime-webgl 2（并入 webgl 源）。
cesium-examples 78 条 2026-10-14 已另行迁入（见 `../cesium/README.md`：底图本地化 + 在线增强
降级，当初 76/78 硬编码 arcgisonline 的顾虑已在壳层补丁解决）。

## 布局约定

```
webgl/
├── WebGLExampleScene.vue     # 统一壳（迁移自 curio，canvas+rAF+ResizeObserver+清理）
├── stage/useGraphicsCleanup.ts   # GPU 资源清理 composable（原样）
├── shared/loadGlMatrix.ts        # gl-matrix 运行时注入器（原样，路径在 public/webgl/libs）
├── jsm-compat/                   # 课程自研库（自包含，无 npm 依赖）
│   ├── graphics/  (58 文件)      # ogl 全套 + dat.gui + spritejs 支撑等
│   ├── mygrapics/ (80 文件)      # ogl 副本（仅 alias 前缀之差）+ 各分类 app
│   ├── webgl/     (26 文件)      # kaikeba jsm/Utils + gl-matrix 支撑
│   └── gl-renderer.esm.js        # 课程渲染器 esm 化生成物（勿手改）
├── webgl/kaikeba-webgl/<章节>/<id>.vue
├── graphics/<专题>/<id>.vue
└── mygrapics/<专题>/<id>.vue
```

- 组件按 `{id}.vue` 落盘，目录镜像 curio；`@/examples/...` 引用在拷贝时统一改写为
  `@webgl-examples/...`（别名注册于 vite.config.ts / tsconfig.json）。
  ⚠ 改写必须覆盖 .mjs——ogl 的 index.mjs barrel 各有 ~37 处别名引用，曾因只扫
  .js/.ts/.vue 漏改导致构建失败。
- **gl-renderer 链是本库的生命线**：public/graphics|mygrapics/common/lib/gl-renderer.js
  （UMD，运行时 loadScript）+ jsm-compat/gl-renderer.esm.js（静态 import 侧，由
  `scripts/generate-gl-renderer-esm.mjs` 从 UMD 生成、勿手改）。curio 曾因丢失该链
  84 个示例全挂（GL_RENDERER_FIX.md）；两份 UMD md5 相同。
- `loadScript('/graphics|/mygrapics/...')` 运行时加载的 spritejs/d3/topojson 等在
  public/{graphics,mygrapics}/assets/external/，随引用裁剪拷入。
- 9 条 id 改名（原 RENAMES 表，见 git 历史的 gen-webgl-registry.mjs）：跨源重名 cube/test/line +
  gauge/radar 撞 echarts + smoke 撞 three——mg-/g- 前缀消歧，组件内部无 id 自引用，安全。
- 169 条空洞描述（「通过标准渲染流程呈现」模板句）已按 tags 自动重写（rewriteDescription）；
  city-realtime-webgl 2 条手写文案原样保留。
- 2026-10-07 分类归并：57 个源目录名归并为 11 个语义分类（数据按分类全局排序，
  顺序表 webglCategoryOrder 在 webgl-manifest.ts）。
- 2026-10-08 空壳下架：mg-test（画布）与 index-demos（SpriteJS）为 curio 侧空脚手架，
  325→323 条盘面（本库现役 150，其余为迁移后各轮治理下架，见数据文件与提交历史）。

## 类型检查

`src/chart-examples/webgl` 已加入 tsconfig exclude（同 three 的理由：curio 转换稿按
类型宽松现实写作，逐条修会破坏与上游一致性）。jsm-compat 以 .js 为主天然不在检查范围。

## 数据维护（2026-10-08 起）

**gen-webgl-registry.mjs 已移除、curio 侧四源已清理**——webgl.json / webgl-manifest.ts
转为冻结数据，条目级增删改直接手改这两个文件（webgl-data.test.ts 三方一致性会兜底）。
gen 重跑会从 curio 原版覆盖组件文件（曾冲掉 path-intersection-record 的手修），这是移除
它的直接原因；历史上需跨源重建时去 git 历史找 gen 脚本。

```bash
node scripts/sweep-webgl.mjs                   # 逐条渲染清扫（前置：preview 4173）
node scripts/audit-webgl-presentation.mjs webgl  # 呈现质量审计（空媒体/破图/死画布）
node scripts/convert-webgl-thumbs.mjs          # 封面 → webp（640/q78，已执行）
```

## 防线

- `webgl-data.test.ts`：webgl.json ↔ manifest ↔ 封面文件三方一致。
- `charts-data.test.ts`：id↔SFC 守恒、schema（webgl 段已并入 FILES，总数 1332 含 cesium 60）。
- sweep 外链检测 + badFetch 拦截兜底资产漏拷。
