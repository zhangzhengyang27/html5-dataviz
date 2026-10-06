# three 示例库（迁移自 curio）

本目录是 Three.js 三维示例库，2026-10-04 起从 curio 项目（Desktop/curio，本机仓库，无 remote）分批迁入，作为站点第三个图表库（`/charts/three`）。

## 布局约定

```
three/
├── ExampleScene.vue          # 壳组件（迁移自 curio components/ExampleScene.vue，改 1 处 import）
├── stage/                    # 壳的配套 composables（迁移自 curio src/composables、src/three）
│   ├── useExampleStage.ts    # 场景装配 + 清理（多 1 处 forceContextLoss，见文件头注释）
│   ├── useRenderLoop.ts      # rAF 循环（原样）
│   └── gc.ts                 # Object3D 递归 dispose（原样）
├── threejs-lesson/<分类>/<id>.vue
└── granary-3d/…
```

- 示例组件按 `{id}.vue` 命名落盘（对齐 echarts/antv 既有约定），目录层级镜像 curio，
  因此组件内 `../../ExampleScene.vue`、`../messageData` 等相对导入**原样生效**。
- 文件与 curio 上游保持一致（拷贝不注入改动），便于对照上游修复单个示例。
  已知偏差（均为最小必要修改）：
  - tsconfig `noUnusedLocals/noUnusedParameters` 比 curio 严格：试点 30 条中 5 个文件
    做了 6 处微修（granary-3d.vue、machineRoom.vue、tank.vue、universe.vue、
    shaderMaterialTest.vue、memory02.vue）。批量迁移后同类问题经 tsconfig exclude 收敛
    （见下"类型检查"节）。
  - 外链清零（内网部署硬前提）：`webgl_loader_3dm.vue` 改 1 行（rhino3dm 库路径 →
    /vendor-rhino3dm/，npm 包 wasm 拷至该处）；three-cesium `loadTiles.vue` 改 2 行
    （draco/basis 解码器路径 → /vendor-draco/、/vendor-basis/）。
  - 下架条目共 8 条（2026-10-05 终态，总数 997→989）：
    - EXCLUDE_IDS 7 条（scripts/gen-three-registry.mjs）：textParticle、personFirstMove
      （暗用 Cesium）；webgpu_tsl_editor、webgpu_tsl_transpiler（monaco 重依赖）；
      webgl_morphtargets_webcam（mediapipe wasm）；webgl_materials_texture_html
      （实验性 HTML-in-canvas API + polyfill 自身 throw）；webgl_loader_nrrd
      （0.186 重构 Volume/VolumeSlice API，转换稿不兼容）。
    - displayOverrides hidden 1 条：test（curio 标记的调试页，走 metadata 通道）。
  - 教学系列合并 15 条（2026-10-06，重复排查处置，总数 989→974）：
    earth-lessons 六课合 1（课程切换）；dpr/illustration/renderStructure 合 1；
    全屏/动画/帧率/辅助线 合 1；rotate01~04 合 1；几何体/自带几何体顶点 合 1；
    点线/索引 合 1。新组件：earth-lessons.vue、render-basics.vue、sceneBasics.vue、
    rotate-around-axis.vue、basicGeometry.vue、points-lines-index.vue；
    数据手术见 scripts/merge-three-teaching-series.mjs。
  - earth-lessons 课程 JS 迁入组件树（2026-10-06）：55 个 .js 从
    `public/external-examples/earth-lessons/<key>/` 移至
    `earth-lessons/lessons/<key>/`——public 下的裸导入 `'three'` 走原生 ESM 直载
    无法解析（生产构建下六课从未真正渲染过，sweep 实证），进 src 后由 vite
    解析为站内同一 three 实例；贴图/JSON 数据仍留 public，相对路径由
    useEarthLessonsBaseUrl 的 loader 补丁解析。

## 类型检查

`src/chart-examples/three` 已加入 tsconfig exclude：974 个示例按 curio 的
"three 类型不可见"现实写作（curio 的 vendored three 无类型声明，代码大量依赖 any 逃逸），
接入 npm three 的严格 @types 后会产生 2500+ 误报，且逐条修会破坏与上游的一致性。
壳层 stage/*.ts 在目录内同样豁免；站点自有代码保持 strict 不变。

## 详情页挂载契约

示例组件可声明 `props.example`，详情页挂载时传入合成 ChartExample（含 `globals`——
curio registry 的资产根路径注入，如 `ASSET_HOST: '/threejs-official/'`、
`FILE_HOST: '/external-examples/3d-file-server/'`）。**注意**：`example.globals` 链路
曾断裂（详情页不传 example → 组件拼出 `undefinedfiles/...` URL），修复于 2026-10-05；
改动挂载点时必须保留 `:example="example"`。

## vite alias（外链清零相关）

npm three 官方源码裸写 CDN URL，本站逐一处理：
- `TTFLoader.js`/`demuxer_mp4.js` 的 jsdelivr import → alias 到 npm opentype.js / mp4box
  （**这两个 CDN import 会被 rollup 提升进 ExampleScene 共享 chunk**，导致所有示例页发外链）
- `AmmoPhysics.js` 的运行时 import → vendor 副本改 AMMO_PATH（public/vendor-ammo/）
- `ecsy.module.js`（npm three@0.186 已移除）→ curio 快照（three/vendor/）
- 壳组件经相对路径被示例引用；`ExampleScene.vue` 本身不是示例条目，
  出现在 charts-data 的 SFC id 集合里属预期（无同名 JSON 条目即可）。

## 再生成 / 扩量

**gen-three-registry.mjs 已不可跑（2026-10-06）**：其输入 curio registry 的 three 侧
分片已随 curio 清理删除。此后 `three.json` + `three-manifest.ts` 即事实源，元数据改动走：

```bash
node scripts/fix-three-titles.mjs --dry-run   # 标题修复（映射见 three-title-fixes.mjs）
node scripts/merge-three-teaching-series.mjs  # 教学系列合并（2026-10-06 已应用）
```

原 gen 脚本职责（保留作历史参考）：curio registry 解析（容忍手写分片的尾随逗号）→
组件拷贝改名 → `src/data/charts/three.json` 按 source 合并（幂等）→
静态路径扫描式资产裁剪拷贝 → id 唯一性 / 组件存在 / 封面存在校验。

## 防线

- `src/data/charts/__tests__/three-data.test.ts`：three.json ↔ manifest ↔ 封面文件三方一致。
- `charts-data.test.ts`：id↔SFC 守恒、元数据 schema（three 段已并入 FILES）。
- 运行时资产在 `public/` 下**沿用 curio 原路径**（`/external-examples/…`、`/granary-3d/…`、
  `/example-thumbs/…`），只拷被引用文件（引用裁剪）——404 由 smoke/audit 的 HTTP≥400 检测兜底。
