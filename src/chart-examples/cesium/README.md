# cesium 示例库（迁移自 curio）

本目录是「Cesium」示例库（`/charts/cesium`，独立顶级导航），2026-10-14 从 curio 项目
cesium-examples 源迁入后经 2026-12-02 精简，现役 **60 条**（迁移时 registry 78 条减 1 条
隐藏调试页 `tools/test`，再下架 17 条重复/低价值项），7 个语义分类：
基础功能 21 / 图层管理 10 / 视觉特效 5 / 进阶特效 15 / 离线应用 4 / 工具方法 2 /
综合应用 3（教学序 `cesiumCategoryOrder` 在 `../cesium-manifest.ts`）。

## 引擎加载（与 curio 同模式）

引擎**不经 npm 打包**：共享壳 `CesiumExampleScene.vue` 动态注入
`<script src="/node_modules/cesium/Build/Cesium/Cesium.js">` 用 `window.Cesium`，
Build 产物按自身 src 推导 Workers/Assets 基址（无需 CESIUM_BASE_URL）。dev 由 Vite
直接伺服；prod 由 `scripts/copy-cesium-deps.mjs`（build script 已接）把
`node_modules/cesium/{Source,Build/package.json}` 按原路径补进 `dist/node_modules/`。

**⚠ 必须同步加载 widgets.css**（壳已处理）：它提供
`.cesium-widget-cesiumWidgetContainer { height:100% }` 等 widget 容器链样式——缺失时
Viewer 画布塌到 300×150 默认尺寸整页黑屏，且 DOM/错误信号全绿（canvas 存在、零
pageerror），sweep 检不出，只有像素级目检能发现（2026-10-14 IAB 实测定位）。

**版本冻结 cesium@1.142.0**：组件里有 `viewer._cesiumWidget._creditContainer` 私有 API
写法与 `cesium-transform-controls`（其裸 `'cesium'` 导入解析到 npm 包、打包进 cesium-vendor
懒加载 chunk，仅 `transformControls` 页面加载），升级版本需整库回归。

## 零外链离线化（本站硬前提，壳组件集中补丁）

| 处置 | 条目 | 方式 |
|---|---|---|
| ArcGIS 在线底图 | 76 条的背景板 | 壳内把 `ArcGisMapServerImageryProvider.fromUrl` 重定向到本地单张全球影像 `images/offlineLayer/world_img.jpg`（117 处调用一次覆盖，组件零改动） |
| 天地图 WMTS | 4 条（tiandituLayer/wmts/boundBorder/switchView） | 教学点=在线服务本身。无 `VITE_TDT_TOKEN` 时壳内把 WMTS 构造器替换为透明 1px（data URL 零请求）+ 挂降级提示条 |
| github.io gz-city tileset | 4 条（cityLight/tilesShader/loadModel/viewshedSphere） | 改用本地 `3dtiles/house/tileset.json`（CityLight 原版另引用已死链 guangfus:663；test 资产是狭长地形，不适合做建筑展示） |
| 高德/百度/mars3d/外网IP WMTS | 6 条 | UrlTemplateImageryProvider 换本地离线瓦片（`map/Gaode`、`map/Baidu`） |
| fire.png 相对路径 | fire | curio 存量 404 缺陷，改绝对路径 |
| WMS / Cesium Ion 地形 | wms、terrainLayer、cesium_three | **在线增强条目**（共 7 条含天地图组），离线/无 token 降级，sweep 豁免 |

**在线增强豁免集（7 条）三处同步**：`sweep-cesium.mjs` 的 `ONLINE_OK`、
`audit-webgl-presentation.mjs` 的 `ONLINE_OK`、`cesium-data.test.ts` 第 6 条锁。
改动清单必须三处 + `cesium.json` 描述文案一起改。

在线增强条目依赖的 `VITE_TDT_TOKEN` 见仓库根 `.env.example`（真实值放 `.env.local`，
不入库）。

## 布局约定

```
cesium/
├── CesiumExampleScene.vue        # 共享壳（动态 script 加载引擎 + 离线补丁 + 泄漏防护）
├── cesium-manifest.ts            # 库级清单（../cesium-manifest.ts，冻结数据）
└── cesium-examples/
    ├── cesiumConstants.ts        # VITE_TDT_TOKEN 读取（源样保留）
    ├── cesiumHeatmap.ts          # 热力图工具（源样保留）
    └── cesiumExamples/{分类}/{id}.vue   # 60 个示例组件
```

- 组件按 `{id}.vue` 落盘（curio 转换稿的 `{PascalCaseId}Example.vue` 命名已按 registry
  id 全量重命名，详情页解析器 `findLocalModule` 只认 `/{id}.vue`）。
- 4 条与既有库撞名的 id 加 `cz-` 前缀消歧（webgl 迁移 mg-/g- 先例）：
  `cz-cssElement`、`cz-flyLine`、`cz-radar`、`cz-cityLight`（SFC 文件名同步）。
- `@/examples/...` 引用已改写为 `@cesium-examples/...` 别名（vite.config.ts / tsconfig.json）。
- 组件通过 `props.example.globals` 拿资产根（HOST/FILE_HOST，来自 manifest 条目）。

## 类型检查

`src/chart-examples/cesium` 已加入 tsconfig exclude（同 three/webgl 理由：curio
转换稿按类型宽松现实写作，逐条修会破坏与上游一致性）。

## 数据维护（迁入即冻结）

cesium.json / cesium-manifest.ts 为冻结数据，条目级增删改直接手改（对齐由
cesium-data.test.ts 兜底）。无生成器——生成脚本 gen-cesium-data.mjs 是一次性迁移
工具，用后即删（gen 重跑覆盖手改是 webgl 库的既踩坑，见该库 README）。

```bash
node scripts/sweep-cesium.mjs                     # 逐条渲染清扫（前置：preview 4173）
node scripts/audit-webgl-presentation.mjs cesium  # 呈现质量审计（空媒体/破图/死画布）
```

## 已知缺陷（curio 原版存量，迁移时修复 11 条、2026-12-10 收尾 2 条）

迁移 sweep 全量清扫揪出的组件级缺陷（curio 原版即坏——原 HTML 胶水/CDN 全局脚本在
Vue 转换稿中丢失，curio 的 E2E 从未覆盖 cesium 示例渲染所以从未暴露）。已修复 11 条：
cz-cssElement/cssElementTrack/drawDivElement（css2d 容器转换丢失→补建挂 viewer 容器）、
cz-flyLine/curvePipe（`new Event()` 误用 DOM 构造器→Cesium.Event）、ripple/tilesShader/
dynamicWallSimple（`new Cesium.Color.fromCssColorString` 静态方法误 new）、ripple
（`Cesium.defaultValue` 1.142 已移除→`??`）、gradienGeojsonFace（ES2022 类字段遮蔽
createPropertyDescriptor accessor→`declare`）、gaodeTrans（AmapMercatorTilingScheme
全局类丢失→Cesium.WebMercatorTilingScheme）、multPointCluster（Supercluster CDN 全局
→npm 包注入）、3DheatMap（heatmap 容器 getElementById null→viewer 容器回退）、
viewshedSphere（TILESET_URL 全局丢失→本地 3dtiles 路径）。

**2026-12-10 已修复的两条历史遗留（不再显示错误提示）**：
- `echartsFlyLine`：改为在组件内显式 `import echarts`（模块命名空间只读，浅拷贝后可写挂
  `glMap`），并按 ECharts 6 的 `lineStyle`/`label`/`itemStyle` 结构重写；`dataToPoint`
  不可见时返回画布外哨兵坐标而不是 `false`，避免散点布局 `.slice` 崩溃。
- `viewshedSphere`：用 `SimplePolylineGeometry` 射线扇面 + 本地 `3dtiles/house` 替代
  缺失的 3147 行 `ViewShedAnalyser`；GUI 仍保留近/远截面、水平/垂直夹角和旋转控制。
  这是视域体示意，不是逐像素遮挡分析，避免把整套 3K 行运行时搬进 bundle。

**同轮顺带修复**：`tilesShader`/`cityLight` 使用本地 house tileset 并按包围球半径取景
（原 `range=0`/`radius*0.5` 会把相机放进模型内部）；`loadModel` 修正贴地后车的位置与
缩放；`xyz`/`baiDu` 补离线底图和初始中国视角，避免本地瓦片只有 4~5 级时显示成蓝/白球。

**2026-12-10 第二批显示优化**：
- `switchView`：无天地图 token 时不再 `return`，只挂在线服务提示，继续加载 house
  tileset、贴地模型与 GUI；瓦片取景从 `viewBoundingSphere(range=0)` 改为
  `frameTileset`，相机不会再钻进模型内部。
- `cz-flyLine`：初始相机 10,000km 会把北京到各城市的飞线压成像素点，降到
  3,600km 后线段和飞机模型都能看清。
- `multPoint`：64,800 个 billboard 保留作为批量点示例，但增加
  `scaleByDistance` / `translucencyByDistance`，远近按距离缩成点，避免远景糊成
  彩色色块。

**2026-12-10 第三批显示与加载顺序修复**：
- `geojsonFace`：`setGeoPolygon` 是 async，原稿未 await 就把 Promise 传给
  `viewer.flyTo`，相机不会聚焦广东；改为 `await setGeoPolygon` 后再
  `await viewer.flyTo(dataSource)`，现在能看到广东地图和蓝色行政区面。
- `snow` / `rain`：先 `viewer.scene.primitives.add(tileset)` 再 `viewer.flyTo`。
  原顺序先飞后加，模型加载慢时会先飞到空视角。
- `multFaceLine`：10,000 条白色 3px 边线在远景糊成白斑，改为与面同色的细线
  （宽度 0.25、透明度 0.25），保留面+线结构，地球底色不再被盖住。

全量 60 条 sweep（`SWEEP_CONCURRENCY=3`, `SETTLE_MS=5000`）：60/60 干净，
硬失败 0；`lensFlare`/`transformControls`/`instanceRender` 仅 headless 截图失败，
canvas 均正常。

**2026-12-10 第四批：无 token/无底图页面统一兜底**：
- `boundBorder`：不再因为缺天地图 token 就整页 `return`；中国边界 GeoJSON 是本地
  资产，照常渲染。无 token 时补离线底图，仍有边界线可看。
- `defaultLayer`：壳层默认 `baseLayer=false`，原稿没有补任何图层，只剩蓝球；
  现在补 `createOfflineBasemap`，演示可用的默认底图。
- `mapfilterLayer`：本地高德瓦片在 0 级没有图，补离线底图兜底并 `focusChina`
  到 3,000km，避免全球视角落在空瓦片。
- `wms`：雷达 WMS 是半透明覆盖层，下面补离线底图；否则只有蓝球和少量雷达回波。
- `wmts` / `tiandituLayer`：无 TDT token 时补离线底图和中国视角，保留降级提示。
- `terrainLayer`：无 Ion token 时补离线底图和中国视角，保留降级提示。
- `night`：原图 13,500×6,750 的夜间贴图在 `SingleTileImageryProvider` 的 256
  tile 设置下被压成暗蓝空球；新增 2,048×1,024 的 `world_n_2048.jpg` 派生资产，
  并把 `tileWidth/tileHeight` 调到 2048/1024、亮度 2.2/对比度 1.4，城市灯光可见。

**2026-12-10 第五批：性能与后处理**：
- `instanceRender`：100³ = 100 万个盒子实例，headless 直接卡死、真机也只剩个位数帧率；
  改为 32³ = 32,768 个实例（着色器颜色按 `irow` 归一化，网格按半格居中），相机改到
  东南 250km 斜视，才能看清完整晶格。
- `lensFlare`：原后处理用 `czm_unpackDepth` 读单通道 `czm_globeDepthTexture`，解包值
  恒为 0，分支永远输出原场景；且固定机位 + 真实时间，太阳经常在画面外。重写为
  “屏幕空间太阳光晕 + 六边形鬼影”：太阳在相机背后直接透传，否则按眼坐标投影叠加
  光晕；新增 `faceLowSun()` 在一天内搜索太阳高度 2°~20° 的时刻并把相机朝向太阳，
  保证任意日期都能看到效果（`computeIcrfToFixedMatrix` 在 onReady 阶段可能未就绪，
  延后到首帧后再算）。
- `gaode`：本地瓦片只有 3~5 级，补离线底图并 `focusChina` 到 3,000km。
- `3DheatMap`：热力网格覆盖约 22km，原 100km 高空俯视只剩几个像素；改到 15km 高、
  -40° 俯角，立体热力柱清晰可见。

**2026-12-10 第六批：双引擎与拾取示例的演示厚度**：
- `cesium_three`：42km 高空 + -60° 俯视下，整个双引擎场景只剩几十像素。定位到真正的
  病灶不在相机而在高度——`worldRoot` 初始 `placeObjectOnEarth(..., 3200, ...)` 悬在
  3.2km 空中，无 Ion token 时 `sampleTerrainMostDetailed` 取不到地形，这个初值会一直
  保留，场景反而落在相机身后。改为贴地 5m，机位收到 3km / -37°，`LittlestTokyo.glb`
  按包围盒自适应归一到 9 个场景单位（原写死 0.015，实际只有几十厘米高），并居中落地。
  另修三处：`RingGeometry` 经 `rotation.x = +90°` 后法线朝下，默认 `FrontSide` 从上方
  看等于背面剔除，扫描环整块消失（改 `DoubleSide`）；环的片元用
  `smoothstep(1.0, 0.2, d)` 在环体处趋近 0，等于把环擦掉，改按 `d≈0.94~1.0` 的窄带
  重新写；环宽从 0.4R 收到 0.035R，避免在棕色地表上糊成一条土黄带。新增中心光柱
  （开口圆柱 + 向上衰减的加色片元）和半球光/暖色轮廓光，面板回显统一拾取结果。
- `clickEvent`：原稿 `alert()` 阻塞渲染循环、10,000km 全球视角、只有 3 个实体。
  改为页面内 HUD（悬停 / 选中 / 图形 / 经纬度 / 高度），实体扩到 5 类：3 个城市点
  （点+文字）、华北区域面、京沪发光航线、天津立体楼（box）、石家庄信号塔（cylinder），
  左键选中交给 `viewer.selectedEntity` 画 Cesium 自带选中框，双击 `flyTo(entity)`。
  取景改垂直俯视 3,200km：斜视 78° 时广州站点会被推到画面外（y≈991 > 800），
  垂直俯视才能把 23°N~41.5°N 一次装进一屏。顺带补离线底图并在卸载时移除
  `MOUSE_MOVE` / `LEFT_CLICK` / `LEFT_DOUBLE_CLICK` 三个监听。

**2026-12-10 第七批：同构示例合并（60 → 49）**：
- 沿用 webgl / three 的合并模式：新建 6 个合集页放在 `cesium/merged/`，把原页面组件当
  变体（底部胶囊条切换、`:key` 强制重挂载），原 SFC 一个不删。合集页只负责“选哪一页”，
  不复制示例逻辑。合并按“同一教学点、只是参数/数据不同”判定：
  `ogcServices`(xyz/tms/wms/wmts)、`massPoints`(multPoint/multPointCluster)、
  `batchPrimitives`(multFaceLine/multCurve/multText/multBox)、`weather`(snow/rain)、
  `dynamicWalls`(dynamicWall/gradientWall)、`sceneDrawing`(cesiumText/drawLine/drawDivElement)。
- 合并后 cesium 49 条（净减 11），全站示例总数 780 → 769；`chartLibraryCounts`、SEO 文案、
  README、搜索接口与四组断言同步。
- 被吸收的 `wms` / `wmts` 从在线增强豁免清单里撤下（在线依赖现在记在 `ogcServices` 名下），
  `sweep-cesium`、`audit-webgl-presentation`、`gen-trust` 白名单一并跟进。
- 合集首屏不该出现“看着像坏了”的变体，逐个补取景与底图：`multPoint` 原 104km 高空且
  朝上（6.4 万点反而是满屏噪点），退到 12,000km 并把点归一到 2° 步长、3px 大小；
  `cesiumText` 三点原相差 20° 且从不 `add()`，收到 0.6° 间距 + 400km 正俯视；
  `drawLine` 补示例折线并把机位从 10km 退到 900km 框住整条线；`drawDivElement` 抬到 30km
  并给第二张告警卡，让“HTML 跟着三维坐标跑”看得见；`dynamicWall` 因菱形墙中心是空地，
  `zoomTo` / `flyTo(entity)` 都取不到立面，改为南顶点外侧 14km、5km 高、-10° 俯角。
- 这几页都在几百公里以内取景，单张离线底图放大会糊成一片泥，统一改成去影像 + 中性底色
  画布（`globe.baseColor`），让几何体本身成为主体。
- `wms` / `wmts` 两个在线变体补降级取景：`wmts` 无 token 分支直接落中国 6,000km（默认
  全球视角只剩一个蓝球，3,000km 又会把单张离线底图放大成糊泥）；`wms` 先用 5s 超时的
  `no-cors` 探测决定走向——通就加雷达图层并飞美国本土 5,000km，不通就留在离线中国视角，
  两种情况都挂顶部说明，`errorEvent` 再把半透明的失败图层撤掉。

## 防线

- `cesium-data.test.ts`：cesium.json ↔ manifest ↔ 封面文件三方一致 + 分类结构锁 +
  在线增强清单同步锁。
- `charts-data.test.ts`：id↔SFC 守恒、schema（cesium 段已并入 FILES，总数 1941）。
- sweep-cesium 外链检测（ArcGIS/天地图等域扩容）+ badFetch 拦截兜底资产漏拷。
