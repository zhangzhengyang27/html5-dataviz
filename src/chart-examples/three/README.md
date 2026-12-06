# three 示例库（迁移自 curio）

本目录是 Three.js 三维示例库，2026-10-04 起从 curio 项目（Desktop/curio，本机仓库，无 remote）分批迁入，作为站点第三个图表库（`/charts/three`）。

## 2026-12-02 第二轮瘦身：845 → 625（主库 400 + WebGPU 100 + 课程 105 + XR 20）

首轮去重后，845 条之间已没有代码精确重复（Jaccard ≥0.80 仅 6 簇/13 条），继续减只能按“数据可视化相关性 + 技术覆盖面 + 视觉代表性”做策展。第二轮共下架 220 条：

- **官方非 WebGPU 69 条**：基础数学、BufferGeometry 变体、冷门/重复加载格式（3DM/3DS/AMF/BVH/GCode/MDD/PCD/PDB/USDZ/VOX/VRML/XYZ 等）、后期变体（SSAA/TAA/SAO/Afterimage）、Ammo 物理变体；每族保留代表项。
- **第三方 88 条**：`threeExamples/basic` 45 条全部下架（基础课已由课程分区覆盖），40 条主题化 shader（国旗/爱心/玫瑰/Logo/云朵等与数据可视化弱相关），2 条游戏与 1 条区域地图。保留 application 56、particle 20、expand 13、effectComposer 9、animation 7、physics 3、shader 42。
- **WebGPU 33 条**：compute/postprocessing/TSL/材质/实例化/体积的重复变体；剩余 100 条从主库拆为 `section: 'webgpu'`。
- **课程 24 条**：重复基础课、材质/纹理/控制器/灯光入门课；保留完整动画、物理、原生 WebGL 与实战链。
- **XR 6 条**：4 条手部追踪交互变体、AR 平面检测、VR 全景景深重复项。

分区结果：主库非 WebGPU **400**（官方 248 + 第三方 150 + 其他 2）、WebGPU **100**、课程 **105**、XR **20**，合计 **625**。列表页由三个 tab 改为「示例 400 / WebGPU 100 / 课程 105 / XR 20」，URL 支持 `?section=webgpu|course|xr`。

数据侧仍只改 `three.json` + `three-manifest.ts`；物理清理删除 **219 个下架组件 + 219 张 per-id 缩略图（6.39 MB）**。`misc_controls_fly.vue` 因存在用户未提交修改而保留在磁盘，但已从数据清单下架（2026-12-06 该修改处置完毕，文件已删除）。逐条清单见 `docs/three-second-prune-2026-12-02.csv`，汇总报告见 `docs/THREE-SECOND-PRUNE-2026-12-02.html`。

## 2026-12-02 首轮瘦身：971 → 845（主库 690 + 课程 129 + XR 26）

对 971 条做了四层重复审计（id/标题、组件代码精确 md5、行集合 Jaccard ≥ 0.72、封面 md5），结论是**没有大规模复制粘贴**：id/标题无重复，971 条都有 `.vue`，代码精确重复 0 组。最终按编辑取舍下架 106 条、合并 20 条：

- **A1 · 78 条 WebGPU 镜像**：`webgpu_*` 与同名 `webgl_*` 是同一场景的双版本，保留 WebGL 版；WebGPU 独有的 135 条（compute/TSL 等）全部保留，第二轮再筛到 100 条。
- **A2 · 28 条工具/自测/导出/沙盒**：exporter、furnace/pmrem/memory 自测、performance、sandbox 等，不属于“示例”。
- **B · 20 条同题材合并**：snow/fence/radar/gsap/fire 等同题材多稿，保留信息量最大的一版（这批代码并不重复，是编辑取舍）。
- **C · 155 条单独分区**：课程 129（`three-project` 105 + `threejs-lesson` 24）与 WebXR 26 保留，数据上加 `section: 'course' | 'xr'`，列表页用「示例 / 课程 / XR」三个 tab 分开；第二轮再拆出 WebGPU，并把课程/XR 压到 105/20。

数据侧只改 `three.json` 与 `three-manifest.ts`；物理清理只删“按 id 一对一”的文件：**125 个下架组件 + 214 张 per-id 缩略图/截图（约 4.8 MB）**，`webaudio_sandbox.vue` 因有用户未提交修改而保留（2026-12-06 已删除）。共享贴图、模型、HDR、字体与 `3d-file-server` 未动（可能被保留示例跨条目引用，需运行时请求画像才能安全裁剪）。清单与逐条理由见 `docs/THREE-PRUNE-LIST-2026-12-02.html` / `.csv`，执行脚本：

```bash
node scripts/prune-three-library.mjs --dry-run   # 按已确认 CSV 预演，带口径断言
node scripts/prune-three-library.mjs             # 写入 three.json + manifest
node scripts/prune-three-files.mjs --dry-run     # 预演组件/图片物理删除
node scripts/prune-three-files.mjs --apply       # 已执行：125 组件 + 214 图片
```

清理后验证：`vue-tsc --noEmit`、ESLint、107 个单测（32 个文件）与生产构建全部通过；构建 JS chunk 4051 → 3801，`three-vendor` 5401.84 → 5237.62 kB。抽样巡检 31 条（10 个合并目标 + 12 个主库分类代表 + 5 门课程 + 5 条 XR）硬失败 0；`svg_lines` 是 SVG 示例、`webgl_batch_lod_bvh` 仅截图超时，二者 pageerror/console/failed request 均干净。全量 sweep 脚本保留在 `scripts/sweep-three.mjs`，耗时较长未跑完。

### 共享资产清理（2026-12-02）

在组件/缩略图清理之后，又按“资产来源 + 运行画像”删了 14 个只被下架组件引用的文件（7.84 MB）：`steampunk_camera.glb`、`CarbonFrameBike.glb`、`QRCode_buffergeometry.json`、dissolve/NormalMap/fence/flyLine/particle 等散件。`transition1.png` 虽来自下架组件，但保留的 `webgl_postprocessing_transition` 会请求，未删。

资产画像脚本 `scripts/audit-three-assets.mjs` 逐页记录 `public` 资产请求；`scripts/aggregate-three-assets.mjs` 与磁盘清单做差集；`scripts/prune-three-assets.mjs` 只接受 git 跟踪的 `public/` 文件、默认 dry-run。当前画像覆盖 720/845 页（125 条 WebGPU 在 headless 无 WebGPU，未纳入），因此 94.5 MB“未请求 + 无源码强引用”候选没有直接删：其中包含 glTF/FBX/3DTiles 依赖、交互后才加载的资产和跨库共享文件。清单与说明见 `docs/THREE-ASSET-AUDIT-2026-12-02.html` / `docs/three-asset-prune-2026-12-02.csv`。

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

`src/chart-examples/three` 已加入 tsconfig exclude：盘上 633 个 .vue 按 curio 的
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

## 2026-12-02 健康巡检修复

全量巡检把 13 条硬失败压到 3 条；15 个真实资源/初始化/着色器问题已修复并纳入生产构建：

- 资源路径：`webgl_geometry_text` 字体、`webgl_postprocessing_3dlut` LUT 改走
  `ASSET_HOST`；`webgl_loader_ldraw` 改用 `setPartsLibraryPath()`，避免模型 URL 被二次拼接。
- 解码器：`webgl_animation_keyframes`、`webgl_loader_gltf_animation_pointer` 的
  Draco/KTX2 解码器改走 `/vendor-draco/gltf/`、`/vendor-basis/`，不再落到
  `node_modules/.vite` 的 SPA fallback。
- 异步初始化：`webgl_animation_keyframes`、`webgl_animation_skinning_blending`、
  `webgl_animation_skinning_additive_blending`、`webgl_loader_gltf_animation_pointer`、
  `webgl_camera_logarithmicdepthbuffer`、`webgl_custom_attributes_lines` 在模型/字体
  加载完成前加 guard，避免 `mixer`、`line`、`objects` 为空时每帧抛错。
- IFC：`web-ifc` wasm 改为本地 `public/threejs-official/wasm/web-ifc/`，并修复
  `_tmpColor` 在顶层 `await` 之后导致的 TDZ。
- 着色器：`webgl_buffergeometry_attributes_none` 给 RawShaderMaterial 补
  `modelViewMatrix`/`projectionMatrix` 与 precision；`webgl_gpgpu_birds(-gltf)` 补
  position shader 的 `bounds` 常量；`webgl_gpgpu_protoplanet` 补 `delta` uniform 与
  初始化 guard。
- 后期：`webgl_shaders_ocean` 补 `outputBufferType: THREE.HalfFloatType`。

巡检脚本 `scripts/health-three.mjs` 支持断点续跑与 `HEALTH_IDS=a,b` 定向复测。
845 条中 829 条拿到结果（826 干净 / 3 硬失败），16 条因 WebXR/AR 或无头页面被回收
未完成。剩余 3 条是环境/集成限制，不再强行改示例：

- `webgl_materials_video_webcam`：无头环境没有摄像头。
- `webgl_loader_texture_ultrahdr`：无头 Chromium 不支持 UltraHDR gainmap 解码。
- `webgl_loader_3dtiles`：`renderer.setEffects()` 的 NormalPass/CloudsEffect
  深度贴图接入仍未打通，错误为 `CloudsMaterial` 缺少 `readDepthValue`。

## 防线
## 防线

- `src/data/charts/__tests__/three-data.test.ts`：three.json ↔ manifest ↔ 封面文件三方一致。
- `charts-data.test.ts`：id↔SFC 守恒、元数据 schema（three 段已并入 FILES）。
- 运行时资产在 `public/` 下**沿用 curio 原路径**（`/external-examples/…`、`/granary-3d/…`、
  `/example-thumbs/…`），只拷被引用文件（引用裁剪）——404 由 smoke/audit 的 HTTP≥400 检测兜底。
