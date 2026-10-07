#!/usr/bin/env node
/**
 * curio → html5-dataviz webgl/graphics/mygrapics/city 示例库迁移脚本。
 *
 * 与 gen-three-registry.mjs 同构，差异：
 *  - 目标库 id = 'webgl'（独立图表库 /charts/webgl），组件落 src/chart-examples/webgl/
 *  - 源分片为手工维护 registry（无生成器/尾随逗号问题），但同构 JSON.parse 剥壳
 *  - 别名改写：@/examples/... → @webgl-examples/...（jsm-compat 课程库自包含，
 *    gl-renderer.esm.js 已随壳层移植，见 webgl/jsm-compat/）
 *  - 描述重写：curio 的 webgl/graphics/mygrapics 三源描述是模板句（「…通过标准渲染
 *    流程呈现。」），按 tags 自动改写为带技术点的真实描述；city 手写文案原样保留
 *  - 无 EXCLUDE_IDS（四源全量 325 条全迁）
 *  - 分类归并（2026-10-07）：57 个源目录名归并为 11 个语义分类（CATEGORY_MERGE），
 *    数据按 NEW_CATEGORIES 全局排序保证同分类连续；侧边栏/分组条顺序由
 *    webgl-manifest.ts 的 webglCategoryOrder 输出
 *
 * 用法：node scripts/gen-webgl-registry.mjs [--dry-run] [--curio /path/to/curio]
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, statSync, readdirSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CURIO_DEFAULT = '/Users/zhangzhengyang/Desktop/curio'
const SOURCES_ALL = ['webgl', 'city-realtime-webgl', 'graphics', 'mygrapics']

// 下架条目（curio 侧即坏或与本站路由不兼容，已实证）：
// - weather ×5：beijing_2014.csv 在 curio 全库缺失（fetch 相对路由 404），curio 的
//   "ok" 是 csvParse(HTML) 宽容假绿
// - gl-raffle：doodle.load('./lib/fragment.glsl') 依赖的 lib/ 目录在 curio 不存在
// - g-gauge/g-radar：qcharts lineCap 'round' 校验抛错，curio 截图同为 fail
// - index-docs：转换稿内联 webpack runtime 的相对 chunk 加载与本站 /charts 路由不兼容
const EXCLUDE_IDS = new Set([
  'index1-weather', 'index2-weather', 'index3-weather', 'index4-weather',
  'index5-weather', 'index6-weather', 'index7-weather',
  'index-gl-raffle', 'index-docs', 'gauge', 'radial',
  // 改名后的 id 也纳入（合并清除匹配的是 JSON 里存的新 id，生成拦截匹配旧 id）
  'g-gauge', 'g-radar',
  // github-contributions：spritejs 双实例问题（bundle 化后内部相对依赖断裂，
  // ?url+原生 import 下 sprite-extend-3d 与 spritejs 的实例图仍解析失败，
  // 'attributes'/'Attr' undefined）——curio 的 vite8 行为无法在 vite5 复刻，2 轮改造后下架
  'index-github-contributions',
  // 渲染结果完全重复（2026-10-06 查重 audit-webgl-duplicates.mjs：与保留方逐字节
  // 仅差注释/一个顶点，同屏并存即"重复条目"观感的直接来源）：
  // - 3-先旋转后位移 ≡ 2-先移动后旋转（课程源 05 章 bug：变换顺序没改）
  // - 03-基本规范   ≡ 01-打印向量（08 章课时源码未更新）
  // - 3-webgl同步绘图原理：与 4- 只差画 1 点 vs 画 2 点，保留信息量更大的 4-
  '3-先旋转后位移', '03-基本规范', '3-webgl同步绘图原理',

  // ── 合并吸收（2026-10-06 二期治理）：以下 50 条并入 8 个带切换控件的合并示例
  // （src/chart-examples/webgl/merged/，见 MERGED_EXAMPLES），原 id 全部下架 ──
  // primitive-modes ← kaikeba 03 章 8 条图元课时
  '1-绘制多点', '2-绘制三角面', '3-线', '4-独立三角形', '5-三角带',
  '6-三角带画矩形', '7-三角扇画矩形', '8-独立三角形拼矩形',
  // texture-wrap ← kaikeba 06 章 5 条纹理平铺课时
  '07-纹理', '08-非二次幂图像', '09-纹理复制', '10-纹理镜像复制', '11-分子贴图',
  // random-shapes-perf ← graphics/performance_canvas 8 条策略课时
  'layers', 'random-shapes', 'random-shapes-cache', 'random-shapes-filter',
  'random-shapes-filter-pass', 'random-shapes-optimized', 'random-shapes-path2d',
  'random-shapes-worker',
  // pixel-processing ← mygrapics/pixels 9 条滤镜课时
  'index1', 'index2', 'index2-2', 'index2-3', 'index3', 'index4', 'index5', 'index6', 'index7',
  // ogl-lights ← graphics/lights 4 条光照课时
  'ambient-light', 'directional-light', 'point-light', 'spot-light',
  // cylinder-camera ← mygrapics/3d-camera 3 条投影/相机课时
  'cylinder-3d-camera', 'cylinder-ortho', 'cylinder-perspective',
  // repeat-patterns ← mygrapics/shaping-functions 3 条平铺课时
  'circle-repeat', 'line-repeat', 'triangle-repeat',
  // turtle-sketch ← graphics/sketch 10 条海龟笔迹课时
  'index1-sketch', 'index2-sketch', 'index3-sketch', 'index4-sketch', 'index5-sketch',
  'index6-sketch', 'index7-sketch', 'index8', 'index9', 'index10',

  // ── 琐碎变体下架（同程序仅差随机种子/序号/记录开关，无可合并价值，保留信息量
  //    最大的一条；audit-webgl-duplicates.mjs ≥0.9 簇内人工甄别）──
  'random-triangles-2', 'random-triangles-3', // 保留 random-triangles-1
  'random-shapes-2', // 保留 random-shapes-1
  'random2', // 保留 random
  'path-intersection', // 保留 record 版
  'index-hierarchy-2', // 保留 index-hierarchy
  'mercator', // 保留 topojson 版
  'frame-animate-animate', // 保留 graphics/frame-animate
  'lerp', // 保留 lerp-easing
  'fragment-rotation-animator2', // 保留 fragment-rotation-animator

  // ── kaikeba 课程章节收敛（用户拍板：渐进课时只留代表性课时；每条删除均有
  //    同章或跨章的保留条目覆盖同一技术点）──
  // webgl 入门：4-一个点 与 1-base/1-绘制单个点 跨课程重复
  '4-一个点',
  // 02 章：JS 传值模式三连（点位/尺寸/颜色）保留 1-；鼠标交互三连保留 2-；
  // 星空动画保留 12-（眨眼），删静态 11-
  '6-js改变顶点尺寸', '8-js修改顶点颜色',
  '7-鼠标随机改变顶点尺寸', '9-鼠标绘制随机颜色的点', '5-鼠标连续绘点',
  '11-绘制星空',
  // 03 章：异步绘图保留 II；多线/转面由 14-狮子座、16-鼠标绘制面 覆盖
  '9-异步绘图', '13-鼠标画多线', '15-图形转面',
  // 04 章：手写矩阵四连由 13-矩阵库 覆盖（实用终态），保留综合应用
  '7-二维矩阵', '8-js建立二维矩阵', '9-四维矩阵', '10-js建立四维矩阵',
  // 05 章：变换顺序由 2-/5- 覆盖；视图/模型矩阵由 07 章与 3 章 MVP 覆盖；
  // 布点/塑形艺术变体与 mygrapics 造型函数族重复，保留 12-风起
  '1-位移加位移', '4-先旋转后缩放',
  '6-视图矩阵', '7-视图矩阵-threejs', '8-模型矩阵',
  '10-布点', '11-塑形',
  // 06 章：顶点色渐进三连 + 色彩变体由 04-彩色三角形 覆盖；纹理模块化是重构课；
  // 15-/17- 与 14-正片叠底/16-纹理转场 同族
  '1-多点同色', '2-多点异色', '3-数据合一', '05-一抹绿意', '06-一片春色',
  '13-纹理模块化', '15-纹理混合', '17-花样转场',
  // 08 章：GLSL 语言课保留 打印向量/struct/函数/限定词；渐变族保留 画布/径向/三点；
  // 放射与噪声艺术族保留 杂色/肌理/放射/湍流/全景图/金属按钮
  '02-01-打印多个向量', '02-02-打印多个向量-适配不同分辨率的设备',
  '04-变量', '05-向量', '06-矩阵', '07-向量运算', '08-矩阵运算', '10-数组',
  '11-for循环', '14-变量的作用域',
  '16-线性渐变', '17-多节点线性渐变', '18-多节点线性渐变-js传值',
  '19-多节点线性渐变-js传值-数据优化', '21-极坐标渐变',
  '24-杂色动画', '27-放射旋转', '28-放射闪烁', '29-来自深渊的凝视',
  '30-数字山谷', '31-正弦型放射', '32-光影沉浮',
  // 1-base：与 02/03 章跨章重复的入门步，保留 单个点/贪吃蛇/时钟/变换综合
  '3-动态绘制点并改变颜色', '4-绘制线', '5-绘制三角形', '6-绘制多边形',
  // 2-texture：坐标系关系是多重纹理的细节课，保留 单纹理/多重纹理/雾气
  '3-多重纹理坐标系关系',
  // 3 章：视点/投影/光照的渐进步——交互视点保留 3-；投影保留 6-透视（正交由
  // cylinder-camera 覆盖）；光照保留 19-逐片元（光源类型由 ogl-lights 覆盖）；
  // 隐藏面/穿衣正方体/动起来由 MVP/魔方/跳动的盒子 覆盖
  '1-视点改变影响三维展示效果', '2-模型矩阵与视图矩阵共同作用',
  '4-动态改变可视域范围', '5-正射投影', '9-隐藏面消除',
  '13-绘制穿衣服的正方体', '14-让正方体动起来', '15-平行光', '16-点光源',

  // ── 空壳组件下架（2026-10-07 呈现质量审计 scripts/_tmp-audit-presentation.mjs 全库
  //    扫描结论）：curio 侧就是空脚手架（init 函数为空、无任何渲染内容），发布即
  //    "空白方块/空页面"：
  // - mygrapics/canvas/test（mg-test「画布」）：裸 512×512 canvas + 空 init
  // - graphics/vis-geo-earth/demos/index-demos（「SpriteJS」）：空 div + 空 init
  // 注意 registry 旧 id 'test' 在 graphics/test（g-test，真条目）与 mygrapics/test 撞名，
  // 排除键必须用 source 限定形式（下方生成循环同时匹配裸 id 与 source/id）。
  'mygrapics/test', 'mg-test',
  'index-demos',
])

const REGISTRY_FILES = {
  'webgl': 'webglExamples.ts',
  'city-realtime-webgl': 'cityRealtimeWebglExamples.ts',
  'graphics': 'graphicsExamples.ts',
  'mygrapics': 'mygrapicsExamples.ts',
}

// 组件内部别名 → 新库别名（拷贝时逐文件改写；引号用捕获组保持）
const IMPORT_REWRITES = [
  [/from (['"])@\/examples\//g, "from $1@webgl-examples/"],
  [/import\((['"])@\/examples\//g, "import($1@webgl-examples/"],
  [/import (['"])@\/examples\//g, "import $1@webgl-examples/"],
]

// id 消歧：curio 的 id 只需 source+category 内唯一，本库要求全局唯一。
// 5 对跨源重名 + smoke 撞 three 库，用源短前缀显式改名（key: `${source}/${id}`）
const RENAMES = new Map([
  ['mygrapics/cube', 'mg-cube'],
  ['mygrapics/test', 'mg-test'],
  ['mygrapics/line', 'mg-line'],
  ['mygrapics/smoke', 'mg-smoke'],
  ['graphics/cube', 'g-cube'],
  ['graphics/test', 'g-test'],
  ['graphics/line', 'g-line'],
  ['graphics/gauge', 'g-gauge'],
  ['graphics/radar', 'g-radar'],
])

// 源级共享文件（相对 components/{source}/）——curio 侧已确认：loadGlMatrix 在 utils（随壳层移植）
const EXTRA_FILES = {}

// 标题消歧覆盖（key: `${source}/${id}`）：curio 三源存在 33 组同名标题（153 条），
// 列表页同章连排时卡片无法区分（audit-webgl-duplicates.mjs 输出）。按组件实际内容
// 逐条人工命名；id 与路由不变，仅改展示名。kaikeba 课时名保持原样，仅跨源重名时
// 给 graphics/mygrapics 侧加限定。
const TITLE_OVERRIDES = new Map([
  // 「shader动画」×10（graphics/animate_webgl：ogl + 缓动/插值/顶点/片元动画族）
  ['graphics/bezier-easing', '贝塞尔缓动动画'],
  ['graphics/fragment-rotation-animator', '片元旋转动画'],
  ['graphics/fragment-rotation-animator2', '片元旋转动画 II'],
  ['graphics/lerp', '线性插值动画'],
  ['graphics/lerp-easing', '缓动插值动画'],
  ['graphics/particle', '粒子动画'],
  ['graphics/vertex-move-animator', '顶点位移动画'],
  ['graphics/vertex-move-easing', '顶点位移缓动'],
  ['graphics/vertex-rotation', '顶点旋转动画'],
  ['graphics/vertex-rotation-animator', '顶点旋转缓动'],
  // 「噪声」×9
  ['graphics/cellular-animation', '细胞噪声动画'],
  ['mygrapics/cellular-noise', '细胞噪声'],
  ['mygrapics/clouds', '云层噪声'],
  ['mygrapics/gradient-noise', '梯度噪声'],
  ['mygrapics/noise-lines', '噪声线条'],
  ['mygrapics/noise-sdf', '噪声 SDF 造型'],
  ['mygrapics/noise-sky', '噪声星空'],
  ['mygrapics/noise2d', '二维噪声'],
  ['mygrapics/simplex-noise', '单纯形噪声'],
  // 「帧动画」×2
  ['graphics/frame-animate', '逐帧动画序列'],
  ['mygrapics/frame-animate-animate', '逐帧播放器'],
  // 「Document」×10（curio 占位标题，按实际渲染内容命名）
  ['graphics/d3-dom', 'd3 + DOM 混合渲染'],
  ['graphics/d3-spritejs', 'd3 + SpriteJS 混合渲染'],
  ['graphics/b-globe', 'TopoJSON 3D 地球'],
  ['graphics/beam', '地球光束飞线'],
  ['graphics/mars', '火星贴图球体'],
  ['graphics/normalmap', '地球法线贴图'],
  ['mygrapics/animate-delta', '帧间隔驱动动画'],
  ['mygrapics/animate-time', '时间戳驱动动画'],
  ['mygrapics/animator', '动画控制器'],
  ['mygrapics/lerp-animate', '插值动画'],
  // 「人群-时间-性别」×4（graphics/park-people 公园人流看板系列）
  ['graphics/charts', '人流看板：时段折线'],
  ['graphics/charts2', '人流看板：性别饼图'],
  ['graphics/charts3', '人流看板：分布与地图'],
  ['graphics/charts4', '人流看板：折线柱状组合'],
  // 「Bar graph」×4（data-graph-css/svg）
  ['graphics/areagraph', 'CSS 面积图'],
  ['graphics/bargraph-data-graph-css', 'CSS 柱状图'],
  ['graphics/linegraph', 'CSS 折线图'],
  ['graphics/bargraph-data-graph-svg', 'SVG 柱状图'],
  // 「光照」×4（graphics/lights Ogl 光照族）
  ['graphics/ambient-light', '环境光'],
  ['graphics/directional-light', '平行光'],
  ['graphics/point-light', '点光源'],
  ['graphics/spot-light', '聚光灯'],
  // 「Ogl」×2
  ['graphics/phong', 'Phong 光照圆环'],
  ['graphics/specular', '高光反射'],
  // 「纹理」「立方体」「Canvas性能」「Path相交」「线条」「Mercator」「Hierarchy」跨源重名
  // 注意：经 RENAMES 改名的条目（mg-/g- 前缀）覆盖键必须用 curio 旧 id
  ['graphics/with-texture', '贴图地球'],
  ['mygrapics/cube', '3D 立方体'],
  ['graphics/cube', '法线贴图立方体'],
  ['graphics/canvas-circles', 'Canvas2D 圆点性能'],
  ['graphics/svg-circles', 'SVG 圆点性能'],
  ['graphics/path-intersection', 'Path 相交检测'],
  ['graphics/path-intersection-record', 'Path 相交记录'],
  ['graphics/webgl-lines', 'WebGL 线条'],
  ['graphics/webgl-lines-extrude', 'WebGL 挤出线条'],
  ['graphics/mercator', '墨卡托投影'],
  ['graphics/mercator-topojson', '墨卡托投影（TopoJSON）'],
  ['mygrapics/index-hierarchy', 'Canvas 层级渲染'],
  ['mygrapics/index-hierarchy-2', 'Canvas 层级渲染 II'],
  // 「Spots」×3（performance-more 光斑性能）
  ['graphics/point-primitives-circle', '圆形光斑性能'],
  ['graphics/point-primitives-rect', '方形光斑性能'],
  ['graphics/spots-normal', '常规模式光斑'],
  // 「随机多边形」「随机三角形」「随机图形」（performance_webgl / performance_canvas 性能族）
  ['graphics/random-shapes-1', '随机多边形 I'],
  ['graphics/random-shapes-2', '随机多边形 II'],
  ['graphics/random-triangles-1', '随机三角形 I'],
  ['graphics/random-triangles-2', '随机三角形 II'],
  ['graphics/random-triangles-3', '随机三角形 III'],
  ['graphics/layers', '分层绘制随机图形'],
  ['graphics/random-shapes', '随机图形基线'],
  ['graphics/random-shapes-cache', '随机图形：离屏缓存'],
  ['graphics/random-shapes-filter', '随机图形：过滤优化'],
  ['graphics/random-shapes-filter-pass', '随机图形：过滤传递'],
  ['graphics/random-shapes-optimized', '随机图形：综合优化'],
  ['graphics/random-shapes-path2d', '随机图形：Path2D'],
  ['graphics/random-shapes-worker', '随机图形：Worker'],
  // 「重复网格」×5（repeat-and-random）
  ['graphics/grids', '重复网格'],
  ['graphics/mandelbrot', '曼德博集合'],
  ['graphics/maze', '迷宫生成'],
  ['graphics/random', '随机网格 I'],
  ['graphics/random2', '随机网格 II'],
  // 「Sketch」×10（graphics/sketch 手绘系列）
  ['graphics/index1-sketch', '手绘 Sketch I'],
  ['graphics/index2-sketch', '手绘 Sketch II'],
  ['graphics/index3-sketch', '手绘 Sketch III'],
  ['graphics/index4-sketch', '手绘 Sketch IV'],
  ['graphics/index5-sketch', '手绘 Sketch V'],
  ['graphics/index6-sketch', '手绘 Sketch VI'],
  ['graphics/index7-sketch', '手绘 Sketch VII'],
  ['graphics/index8', '手绘 Sketch VIII'],
  ['graphics/index9', '手绘 Sketch IX'],
  ['graphics/index10', '手绘 Sketch X'],
  // 「贝塞尔」「贝塞尔曲线」×4
  ['mygrapics/lerp-bezier', '贝塞尔插值动画'],
  ['mygrapics/lerp-bezier-css', 'CSS 贝塞尔缓动'],
  ['mygrapics/cubic', '三次贝塞尔曲线'],
  ['mygrapics/quadratic', '二次贝塞尔曲线'],
  // 「颜色」×5（color-hints 颜色空间）
  ['mygrapics/color-cubehelix', '立方螺旋色环'],
  ['mygrapics/color-hints-hsl', 'HSL 颜色提示'],
  ['mygrapics/color-hints-rgb', 'RGB 颜色提示'],
  ['mygrapics/color-hsl-problem', 'HSL 色彩失真'],
  ['mygrapics/color-lab', 'LAB 颜色空间'],
  // 「造型函数」×22（mygrapics book-of-shaders 风格，按各 shader 实际造型命名；
  // mg-smoke/mg-line 经 RENAMES 改名，键用旧 id smoke/line）
  ['mygrapics/basic-noise', '噪声基础造型'],
  ['mygrapics/bloom', '辉光后处理'],
  ['mygrapics/blur', '模糊后处理'],
  ['mygrapics/smoke', '烟雾 shader'],
  ['mygrapics/bud', '花苞极坐标造型'],
  ['mygrapics/circle-polar-shader', '极坐标圆'],
  ['mygrapics/clover', '三叶草造型'],
  ['mygrapics/conic', '锥形渐变'],
  ['mygrapics/hsvwheel', 'HSV 色轮'],
  ['mygrapics/rose', '玫瑰线'],
  ['mygrapics/rose2', '玫瑰线 II'],
  ['mygrapics/basic-shaping-functions', '造型函数基础'],
  ['mygrapics/circle-repeat', '圆形平铺'],
  ['mygrapics/circle-shaping-functions', '圆形造型'],
  ['mygrapics/clip', '区域裁剪'],
  ['mygrapics/line-mouse', '随鼠标线条'],
  ['mygrapics/line-repeat', '线条平铺'],
  ['mygrapics/line', '线条造型'],
  ['mygrapics/lineseg-mouse', '鼠标线段跟踪'],
  ['mygrapics/progress', '进度造型'],
  ['mygrapics/triangle-repeat', '三角平铺'],
  ['mygrapics/triangles', '三角形造型'],
  // 「参数方程」×2
  ['mygrapics/index-parametric', '参数方程曲线'],
  ['mygrapics/index-parametric2', '参数方程曲面'],
  // 「像素处理」×9（mygrapics/pixels：getImageData 像素级滤镜系列，变换已逐一核实）
  ['mygrapics/index1', '像素处理：灰度化（手写遍历）'],
  ['mygrapics/index2', '像素处理：灰度化（traverse 封装）'],
  ['mygrapics/index2-2', '像素处理：色彩矩阵滤镜'],
  ['mygrapics/index2-3', '像素处理：高斯模糊'],
  ['mygrapics/index3', '像素处理：灰度渐显动画'],
  ['mygrapics/index4', '像素处理：组合滤镜'],
  ['mygrapics/index5', '像素处理：光照贴图叠加'],
  ['mygrapics/index6', '像素处理：混合贴图采样'],
  ['mygrapics/index7', '像素处理：径向渐隐遮罩'],
  // 「加载纹理」×3（pixels-shader）
  ['mygrapics/combine', '纹理叠加'],
  ['mygrapics/particle-pixels-shader', '像素化粒子'],
  ['mygrapics/texture', '纹理像素采样'],
  // 「三角剖分」×3
  ['mygrapics/polygon2d', '多边形三角剖分'],
  ['mygrapics/polygon2d-collision', '三角剖分碰撞检测'],
  ['mygrapics/trianglu-polygon', '三角剖分填充'],
  // kaikeba 章内同名对（另一条已下架/跨章同名）
  ['webgl/10-异步绘图', '异步绘图'],
  // 与 kaikeba 光照课时同名的 graphics 侧条目
  ['graphics/directional-light', 'Ogl 平行光'],
  ['graphics/point-light', 'Ogl 点光源'],
  // qcharts「基础图形元素」×7：按图元类型命名
  ['graphics/area', '面积图元'],
  ['graphics/bar', '柱状图元'],
  ['graphics/basic', '基础图元组合'],
  ['graphics/line-bar', '折柱混合图元'],
  ['graphics/line', '折线图元'],
  ['graphics/pie', '饼图图元'],
  ['graphics/radar', '雷达图元'],
  // 「基础」×4（ogl/mygrapics 起手示例）
  ['mygrapics/cylinder-3d-basic', '圆柱体基础场景'],
  ['mygrapics/ogl-basic', 'Ogl 起手示例'],
  ['mygrapics/index-basic', '基础示例 I'],
  ['mygrapics/index-basic-2', '基础示例 II'],
])

const args = process.argv.slice(2)
const curioRoot = resolve(args.indexOf('--curio') > -1 ? args[args.indexOf('--curio') + 1] : CURIO_DEFAULT)
const dryRun = args.includes('--dry-run')
const sources = SOURCES_ALL

function idToPascal(id) {
  return id.split(/[-_]/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join('')
}

function parseRegistry(source) {
  const file = join(curioRoot, 'src/examples/registry', REGISTRY_FILES[source])
  const raw = readFileSync(file, 'utf8')
  const body = raw.slice(raw.indexOf('export default') + 'export default'.length).trim()
  return JSON.parse(body.replace(/,\s*([}\]])/g, '$1').replace(/;\s*$/, ''))
}

const copiedComponents = new Set()
const copiedAssets = new Set()
const sourceMap = new Map()
const errors = []
const seenIds = new Set()

function copyFilePreserve(relPath, fromRoot, toRoot, copied) {
  if (copied.has(relPath)) return true
  const from = join(fromRoot, relPath)
  if (!existsSync(from) || !statSync(from).isFile()) return false
  if (!dryRun) {
    mkdirSync(dirname(join(toRoot, relPath)), { recursive: true })
    copyFileSync(from, join(toRoot, relPath))
  }
  copied.add(relPath)
  return true
}

function copyDirPreserve(relDir, fromRoot, toRoot, copied) {
  if (copied.has(relDir)) return true
  const from = join(fromRoot, relDir)
  if (!existsSync(from)) return false
  const rec = (abs, rel) => {
    for (const f of readdirSync(abs, { withFileTypes: true })) {
      const r = `${rel}/${f.name}`
      if (f.isDirectory()) rec(join(abs, f.name), r)
      else copyFilePreserve(r, fromRoot, toRoot, copied)
    }
  }
  rec(from, relDir)
  return true
}

function extractAssetPaths(text, hosts = {}) {
  const paths = new Set()
  const literal = /['"`](\/[A-Za-z0-9_\-\u4e00-\u9fff][^'"`\n]*?)['"`]/g
  let m
  while ((m = literal.exec(text))) {
    let p = m[1]
    const dyn = p.indexOf('${')
    if (dyn >= 0) p = p.slice(0, dyn)
    p = p.split('?')[0]
    if (p.length > 1) paths.add(p)
  }
  for (const name of Object.keys(hosts)) {
    const concat = new RegExp(`\\b${name}\\b\\s*\\+\\s*['"\`]([^'"\`\\n]+)['"\`]`, 'g')
    while ((m = concat.exec(text))) paths.add(`${hosts[name]}${m[1]}`.replace(/([^/])\/\//, '$1/'))
    const tpl = new RegExp(`\\$\\{${name}\\}([^'"\`\\\\\\n]*)`, 'g')
    while ((m = tpl.exec(text))) paths.add(`${hosts[name]}${m[1]}`.replace(/([^/])\/\//, '$1/'))
  }
  return paths
}

/** 空洞描述自动重写 v2（2026-10-06）：curio 三源描述是模板句，v1 按章节 tags 改写
 * 后仍高度同质（136 条被粗粒度 tags 误标「粒子/点云」）。v2 从组件源码提取真实技术
 * 信号 + 分类意图短语生成描述，保留手写文案（city 等）。 */
const CONTENT_FREE = /通过标准渲染流程呈现|这是一个基于/

const CATEGORY_INTENTS = {
  // ── kaikeba 课程章节 ──
  'webgl': 'WebGL 入门课时',
  '02-js与着色器间的数据传输': '「JS 与着色器数据传输」章节课时',
  '03-绘制三角形': '「绘制三角形」章节课时',
  '04-矩阵变换': '「矩阵变换」章节课时',
  '05-复合变换': '「复合变换」章节课时',
  '06-颜色与纹理': '「颜色与纹理」章节课时',
  '07-视图矩阵的本质': '「视图矩阵的本质」章节课时',
  '08-GlSl ES语言': '「GLSL ES 语言」章节课时',
  '1-base': '「WebGL 基础」章节课时',
  '2-texture': '「纹理进阶」章节课时',
  '3-三维世界与光照': '「三维世界与光照」章节课时',
  '4-层次模型': '「层次模型」章节课时',
  // ── graphics 源 ──
  'animate_webgl': 'ogl 渲染栈 shader 动画示例',
  'lights': 'ogl 光照模型示例',
  'qcharts': 'qcharts 图表图元示例',
  'performance-basic': '渲染性能基线示例',
  'performance-more': '渲染性能对比示例',
  'performance-webgl': 'WebGL 批量渲染性能示例',
  'performance_canvas': 'Canvas2D 性能优化示例',
  'repeat-and-random': '重复与随机图形示例',
  'sketch': 'Canvas 手绘风格示例',
  'covid-vis': 'd3-geo 地理数据可视化示例',
  'd3': 'd3 集成示例',
  'd3-spritejs': 'd3 + SpriteJS 集成示例',
  'data-graph-css': '纯 CSS 数据图示例',
  'data-graph-svg': 'SVG 数据图示例',
  'park-people': '公园人流数据看板系列',
  'polyline-curve': '折线与曲线绘制示例',
  'polygon-fill': 'Canvas2D 多边形填充示例',
  'normal-maps': '法线贴图材质示例',
  'misc': '图形算法示例',
  'examples': 'SpriteJS 3D 地球示例',
  '3d-model': '城市三维模型示例',
  // ── mygrapics 源 ──
  'noise': 'GLSL 噪声算法示例',
  'shaping-functions': '造型函数（shaping functions）示例',
  'polar-shader': '极坐标 shader 造型示例',
  'pass': '后处理效果示例',
  'pixels': 'Canvas 像素处理系列',
  'pixels-shader': '纹理像素混合示例',
  'animate': '2D 动画技术示例',
  'bezier': '贝塞尔曲线算法示例',
  'triangluations': '三角剖分算法示例',
  'color-hints': '颜色空间与色彩映射示例',
  'parametric': '参数方程图形示例',
  'parametric-polar': '极坐标参数方程示例',
  'parametric2': '参数方程进阶示例',
  'vector_draw': '向量图形绘制示例',
  'vector_tree': '向量树形结构示例',
  '3d-basic': 'ogl 3D 基础示例',
  '3d-camera': 'ogl 相机控制示例',
  'hierarchy': '层级结构渲染示例',
  'canvas': 'Canvas 2D 示例',
  'coordinates': '坐标系示例',
  'demos': 'SpriteJS 演示示例',
  'webgl_particles': 'WebGL 粒子示例',
  'basic': 'ogl 基础示例',
}

// ── 分类归并（2026-10-07，用户拍板「侧边栏菜单太多，合并一些」）─────────────────
// 迁移源的 57 个原始目录名（kaikeba 章节号 / graphics·mygrapics 仓库目录）对访客无
// 信息量且撑爆侧边栏，归并为 11 个语义分类。NEW_CATEGORIES 顺序即侧边栏与「全部」
// 视图分组条的展示顺序（数据按此全局排序，同分类保证连续）。
// 键空间与 CATEGORY_INTENTS 一致 = 迁移源输出分类 e.categoryLabel || e.category；
// 未收录键直接报错——curio 新增目录时必须在此显式归类，防静默漂移。
const NEW_CATEGORIES = [
  'WebGL 入门与绘制',
  '矩阵变换与三维世界',
  '纹理与像素处理',
  'GLSL 着色器语言',
  '生成艺术',
  '动画与交互',
  '数据可视化应用',
  '光照与后处理',
  '2D 图形算法',
  '渲染性能优化',
  '3D 场景与地球',
]

const CATEGORY_MERGE = {
  // kaikeba/study 两套课程按主题归并（章号仅是课时顺序，访客不需要）
  'webgl': 'WebGL 入门与绘制',
  '02-js与着色器间的数据传输': 'WebGL 入门与绘制',
  '03-绘制三角形': 'WebGL 入门与绘制',
  '1-base': 'WebGL 入门与绘制',
  '04-矩阵变换': '矩阵变换与三维世界',
  '05-复合变换': '矩阵变换与三维世界',
  '07-视图矩阵的本质': '矩阵变换与三维世界',
  '3-三维世界与光照': '矩阵变换与三维世界',
  '4-层次模型': '矩阵变换与三维世界',
  '3d-model': '矩阵变换与三维世界', // axis-angle / euler-angle 旋转表示法
  '06-颜色与纹理': '纹理与像素处理',
  '2-texture': '纹理与像素处理',
  'pixels': '纹理与像素处理',
  'pixels-shader': '纹理与像素处理',
  '08-GlSl ES语言': 'GLSL 着色器语言',
  'noise': '生成艺术',
  'shaping-functions': '生成艺术',
  'polar-shader': '生成艺术',
  'color-hints': '生成艺术',
  'repeat-and-random': '生成艺术',
  'animate_webgl': '动画与交互',
  'animate': '动画与交互',
  'City Realtime': '动画与交互', // 元球融合 / 百叶窗过渡（实时渲染效果演示）
  'webgl_particles': '动画与交互',
  'qcharts': '数据可视化应用',
  'data-graph-css': '数据可视化应用',
  'data-graph-svg': '数据可视化应用',
  'd3': '数据可视化应用',
  'd3-spritejs': '数据可视化应用',
  'covid-vis': '数据可视化应用',
  'park-people': '数据可视化应用',
  'lights': '光照与后处理',
  'normal-maps': '光照与后处理',
  'pass': '光照与后处理',
  'bezier': '2D 图形算法',
  'triangluations': '2D 图形算法',
  'parametric': '2D 图形算法',
  'parametric-polar': '2D 图形算法',
  'parametric2': '2D 图形算法',
  'vector_draw': '2D 图形算法',
  'vector_tree': '2D 图形算法',
  'polygon-fill': '2D 图形算法',
  'polyline-curve': '2D 图形算法',
  'coordinates': '2D 图形算法',
  'canvas': '2D 图形算法',
  'hierarchy': '2D 图形算法',
  'misc': '2D 图形算法',
  'sketch': '2D 图形算法',
  'performance-basic': '渲染性能优化',
  'performance-more': '渲染性能优化',
  'performance-webgl': '渲染性能优化',
  'performance_canvas': '渲染性能优化',
  '3d-basic': '3D 场景与地球',
  '3d-camera': '3D 场景与地球',
  'basic': '3D 场景与地球',
  'examples': '3D 场景与地球',
  'demos': '3D 场景与地球',
}

/** 从组件源码提取真实技术信号（宁缺勿滥：全部为可从代码直接验证的特征） */
function extractSignals(text) {
  const sig = []
  const has = (re) => re.test(text)
  if (has(/drawArrays\(gl\.POINTS|drawElements\(gl\.POINTS/)) sig.push('点图元')
  if (has(/gl\.LINES\b|gl\.LINE_STRIP|gl\.LINE_LOOP/)) sig.push('线段图元')
  if (has(/TRIANGLE_STRIP/)) sig.push('三角带')
  if (has(/TRIANGLE_FAN/)) sig.push('三角扇')
  if (has(/gl\.TRIANGLES\b/)) sig.push('三角形面')
  if (has(/texImage2D|createTexture|sampler2D/)) sig.push('纹理采样')
  if (has(/generateMipmap|MIPMAP/)) sig.push('多级贴图')
  if (has(/REPEAT\b|MIRRORED_REPEAT/)) sig.push('纹理平铺')
  if (has(/uniformMatrix|mat4\(|Matrix4|glMatrix/)) sig.push('矩阵变换')
  if (has(/\bperspective\(|\bortho\(|\bfrustum\(/)) sig.push('投影变换')
  if (has(/createFramebuffer|framebuffer/i)) sig.push('帧缓冲')
  if (has(/readPixels/i)) sig.push('像素读取')
  if (has(/getImageData|putImageData/)) sig.push('Canvas 像素处理')
  if (has(/\bnoise/i)) sig.push('噪声')
  if (has(/requestAnimationFrame|setInterval/)) sig.push('动画循环')
  if (has(/mousemove|mousedown|click|keydown|touchstart|wheel/i)) sig.push('鼠标键盘交互')
  if (has(/\battribute\s+\w/)) sig.push('attribute 顶点传值')
  if (has(/vertexAttribPointer/)) sig.push('顶点缓冲')
  if (has(/from 'ogl'|from "ogl"/)) sig.push('Ogl 渲染栈')
  if (has(/d3-geo|geoMercator|geoPath/)) sig.push('d3-geo 地理投影')
  if (has(/[Ss]priteJS|sprite-extend/)) sig.push('SpriteJS')
  if (has(/qcharts/)) sig.push('qcharts')
  if (has(/topojson/)) sig.push('TopoJSON')
  if (has(/csvParse|\.csv/)) sig.push('CSV 数据')
  if (has(/OffscreenCanvas|new Worker\(/)) sig.push('Worker 离屏渲染')
  if (has(/Path2D/)) sig.push('Path2D')
  if (has(/particle|粒子/i)) sig.push('粒子系统')
  return sig.slice(0, 5)
}

function rewriteDescription(e, source, srcText) {
  const d = e.description ?? ''
  // 手写文案（city-realtime-webgl 等）原样保留
  if (!CONTENT_FREE.test(d) && d.trim()) return d
  const intent =
    CATEGORY_INTENTS[e.categoryLabel] ?? CATEGORY_INTENTS[e.category]
    ?? (source === 'webgl' ? 'WebGL 教学课时' : '图形学示例')
  // 信号已包含在意图短语里的不再重复（如「Canvas 像素处理」×「Canvas 像素处理系列」）
  const sig = extractSignals(srcText ?? '').filter((s) => !intent.includes(s))
  return sig.length ? `${intent}，涉及${sig.join('、')}。` : `${intent}。`
}

// ── 合并示例（2026-10-06 二期治理，用户拍板"全合并+下架"）───────────────────
// 8 个近重复族各收敛为一个带切换控件的组件（src/chart-examples/webgl/merged/，
// 手写维护，gen 不拷贝不覆盖）；被吸收的原条目 id 在 EXCLUDE_IDS「合并吸收」段。
// 缩略图沿用族内代表条目的 webp；sortOrder 由注入逻辑插到同分类末尾。
const MERGED_EXAMPLES = [
  {
    id: 'primitive-modes',
    title: '图元绘制模式',
    category: 'WebGL 入门与绘制',
    tags: ['WebGL'],
    thumbnail: '/example-thumbs/webgl/kaikeba-webgl/03-绘制三角形/1-绘制多点.webp',
    description: '「绘制三角形」章节合并课时：点/线段/线带/线圈/三角面/三角带/三角扇等 10 种图元模式一键切换，涉及点图元、线段图元、三角带、三角扇。',
  },
  {
    id: 'texture-wrap',
    title: '纹理采样与平铺',
    category: '纹理与像素处理',
    tags: ['WebGL'],
    thumbnail: '/example-thumbs/webgl/kaikeba-webgl/06-颜色与纹理/07-纹理.webp',
    description: '「颜色与纹理」章节合并课时：REPEAT 平铺/MIRROR 镜像/MIPMAP 多级贴图与非二次幂合规参数一键切换，涉及纹理采样、多级贴图、纹理平铺。',
  },
  {
    id: 'random-shapes-perf',
    title: '随机图形渲染性能',
    category: '渲染性能优化',
    tags: ['Graphics'],
    thumbnail: '/example-thumbs/graphics/performance_canvas/random-shapes.webp',
    description: 'Canvas2D 性能优化合并示例：基线/离屏缓存/Path2D/滤镜/分层/Worker/综合 8 种策略切换并实时对比 FPS，涉及 Worker 离屏渲染、Path2D、动画循环。',
  },
  {
    id: 'pixel-processing',
    title: '像素处理滤镜集',
    category: '纹理与像素处理',
    tags: ['MyGrapics'],
    thumbnail: '/example-thumbs/mygrapics/pixels/index1.webp',
    description: 'Canvas 像素处理合并示例：灰度/色彩矩阵/高斯模糊/组合滤镜/光照叠加/径向渐隐 8 种效果一键切换，涉及 Canvas 像素处理。',
  },
  {
    id: 'ogl-lights',
    title: 'Ogl 光照模型',
    category: '光照与后处理',
    tags: ['Graphics'],
    thumbnail: '/example-thumbs/graphics/lights/ambient-light.webp',
    description: 'ogl 光照模型合并示例：环境光/平行光/点光源/聚光灯四种光照在同一四几何场景一键切换，涉及 Ogl 渲染栈、动画循环、鼠标键盘交互。',
  },
  {
    id: 'cylinder-camera',
    title: '投影与轨道相机',
    category: '3D 场景与地球',
    tags: ['MyGrapics'],
    thumbnail: '/example-thumbs/mygrapics/3d-camera/cylinder-perspective.webp',
    description: '圆柱场景投影对比合并示例：透视/正交投影一键切换 + 拖拽轨道相机，涉及投影变换、矩阵变换、鼠标键盘交互。',
  },
  {
    id: 'repeat-patterns',
    title: '造型函数平铺图案',
    category: '生成艺术',
    tags: ['MyGrapics'],
    thumbnail: '/example-thumbs/mygrapics/shaping-functions/circle-repeat.webp',
    description: '造型函数（shaping functions）合并示例：圆环/线条/三角三种距离场平铺图案一键切换。',
  },
  {
    id: 'turtle-sketch',
    title: '海龟绘图笔迹集',
    category: '2D 图形算法',
    tags: ['Graphics'],
    thumbnail: '/example-thumbs/graphics/sketch/index7-sketch.webp',
    description: 'Canvas 手绘风格合并示例：同一海龟绘图引擎的 8 组笔迹脚本（彩虹旋转方/科赫雪花/分形树等）一键切换。',
  },
]

const now = new Date().toISOString()
const outJsonPath = join(REPO, 'src/data/charts/webgl.json')
const existing = existsSync(outJsonPath) ? JSON.parse(readFileSync(outJsonPath, 'utf8')) : []
const foreignIds = new Set()
for (const lib of ['echarts', 'antv', 'three']) {
  const p = join(REPO, `src/data/charts/${lib}.json`)
  if (existsSync(p)) for (const e of JSON.parse(readFileSync(p, 'utf8'))) foreignIds.add(e.id)
}

const newEntries = []
const excluded = []
const compRoot = join(curioRoot, 'src/examples/components')
const pubRoot = join(curioRoot, 'public')

for (const [srcIdx, source] of sources.entries()) {
  const reg = parseRegistry(source)
  for (const [i, e] of reg.examples.entries()) {
    if (EXCLUDE_IDS.has(e.id) || EXCLUDE_IDS.has(`${source}/${e.id}`)) { excluded.push(`${source}/${e.id}`); continue }
    const id = RENAMES.get(`${source}/${e.id}`) ?? e.id
    // 唯一性检查基于消歧后的 id（curio 侧 source+category 内唯一，本库要求全局唯一）
    if (seenIds.has(id)) errors.push(`${source}: id 重复 ${id}`)
    seenIds.add(id)
    if (foreignIds.has(id)) errors.push(`${source}: id 与既有库冲突 ${id}`)
    const catDir = e.category || ''
    // curio 侧文件名按旧 id 命名；新 id 只用于落盘名与 JSON/manifest
    const pascal = idToPascal(e.id)
    const candidates = [
      join(source, catDir, `${pascal}Example.vue`),
      join(source, catDir, `${e.id}.vue`),
      join(source, catDir, e.id, 'index.vue'),
    ]
    const hit = candidates.find((rel) => existsSync(join(compRoot, rel)))
    if (!hit) {
      errors.push(`${source}/${e.id}: 组件未找到（${candidates.join(' | ')}）`)
      continue
    }

    const targetRel = join('src/chart-examples/webgl', source, catDir, `${id}.vue`)
    const targetAbs = join(REPO, targetRel)
    const srcText0 = readFileSync(join(compRoot, hit), 'utf8')
    if (!dryRun) {
      mkdirSync(dirname(targetAbs), { recursive: true })
      const rewritten = IMPORT_REWRITES.reduce((t, [re, to]) => t.replace(re, to), srcText0)
      writeFileSync(targetAbs, rewritten)
    }
    copiedComponents.add(targetRel)
    copyRelativeSiblings(hit, srcText0, compRoot, join(REPO, 'src/chart-examples/webgl'), copiedComponents)

    // 资产裁剪：静态字面量 + loadScript 运行时路径（graphics/mygrapics 的主要形态）
    let thumbFinal = null
    for (const p of extractAssetPaths(srcText0, e.globals ?? {})) {
      const from = join(pubRoot, p)
      if (!existsSync(from)) continue
      if (p.endsWith('/')) copyDirPreserve(p.replace(/\/$/, ''), pubRoot, join(REPO, 'public'), copiedAssets)
      else copyFilePreserve(p, pubRoot, join(REPO, 'public'), copiedAssets)
    }
    if (e.thumbnail) {
      // thumbnail 保真（2026-10-06 陷阱根除）：封面已批量转 webp 后，gen 重跑曾把
      // 字段回卷为 curio registry 的 .jpg 并重拷 jpg → 字段指向被 convert 删掉的
      // jpg。现先查同 stem 的 webp 是否已存在，存在则直接沿用 webp 字段、跳过拷贝。
      const rawThumb = e.thumbnail.replace(/^\//, '')
      const decodedThumb = rawThumb.includes('%') ? decodeURIComponent(rawThumb) : rawThumb
      const webpDecoded = decodedThumb.replace(/\.[a-z]+$/i, '.webp')
      const webpRaw = rawThumb.replace(/\.[a-z]+$/i, '.webp')
      if (existsSync(join(REPO, 'public', webpDecoded))) {
        thumbFinal = '/' + webpDecoded
      } else if (existsSync(join(REPO, 'public', webpRaw))) {
        thumbFinal = '/' + webpRaw
      } else {
        if (!copyFilePreserve(rawThumb, pubRoot, join(REPO, 'public'), copiedAssets) && rawThumb.includes('%')) {
          copyFilePreserve(decodedThumb, pubRoot, join(REPO, 'public'), copiedAssets)
        }
        thumbFinal = e.thumbnail
      }
    }

    const rewrittenDesc = rewriteDescription(e, source, srcText0)
    const srcCategory = e.categoryLabel || e.category || ''
    const mergedCategory = CATEGORY_MERGE[srcCategory]
    if (!mergedCategory) {
      errors.push(`${source}/${e.id}: 未归类分类「${srcCategory}」，请更新 gen-webgl-registry.mjs 的 CATEGORY_MERGE`)
    }
    newEntries.push({
      id,
      library: 'webgl',
      title: TITLE_OVERRIDES.get(`${source}/${e.id}`) ?? e.title,
      titleEn: e.titleEn ?? null,
      description: rewrittenDesc,
      category: mergedCategory ?? srcCategory,
      loaderKind: 'local',
      tags: e.tags ?? [],
      difficulty: null,
      sourceUrl: null,
      sortOrder: i,
      status: 'published',
      requiresGl: false,
      requiresMap: false,
      thumbnail: thumbFinal ?? null,
      createdAt: now,
      updatedAt: now,
      ...(e.globals ? { globals: e.globals } : {}),
      __source: source,
      __catIdx: Math.max(0, NEW_CATEGORIES.indexOf(mergedCategory)),
      __srcIdx: srcIdx,
      __regIdx: i,
    })
    sourceMap.set(id, source)
  }
}

const newIds = new Set(newEntries.map((e) => e.id))

// 合并示例注入（2026-10-07 起：落点由下方全局排序决定，终态固定在同分类段末尾）
for (const merged of MERGED_EXAMPLES) {
  if (newIds.has(merged.id)) errors.push(`合并示例 id 与既有条目冲突 ${merged.id}`)
  newIds.add(merged.id)
  if (foreignIds.has(merged.id)) errors.push(`合并示例 id 与既有库冲突 ${merged.id}`)
  newEntries.push({
    id: merged.id,
    library: 'webgl',
    title: merged.title,
    titleEn: null,
    description: merged.description,
    category: merged.category,
    loaderKind: 'local',
    tags: merged.tags,
    difficulty: null,
    sourceUrl: null,
    sortOrder: 0,
    status: 'published',
    requiresGl: false,
    requiresMap: false,
    thumbnail: merged.thumbnail,
    createdAt: now,
    updatedAt: now,
    __catIdx: NEW_CATEGORIES.indexOf(merged.category),
    __srcIdx: sources.length,
    __regIdx: 0,
  })
}

// 全局排序：新分类顺序 → 源顺序 → 源内注册顺序。每个语义分类在数据里连续成段，
// 列表页「全部」视图的相邻分组条（groupContiguousBy）每分类只出一次头，跨源
// 同分类也合并为同一段。排序后按新位次重排 sortOrder。
newEntries.sort(
  (a, b) => a.__catIdx - b.__catIdx || a.__srcIdx - b.__srcIdx || a.__regIdx - b.__regIdx
)
newEntries.forEach((e, idx) => {
  e.sortOrder = idx
})
// 下架条目顺带从旧数据清除（同 three 版幂等合并语义）
const otherEntries = existing
  .filter((e) => !newIds.has(e.id))
  .filter((e) => !EXCLUDE_IDS.has(e.id))
const all = [...newEntries, ...otherEntries]
const dup = all.length - new Set(all.map((e) => e.id)).size
if (dup) errors.push(`webgl.json 内部 id 重复 ${dup} 处`)
if (errors.length) {
  console.error(`✗ ${errors.length} 处错误：\n  ${errors.slice(0, 20).join('\n  ')}`)
  process.exit(1)
}

const MANIFEST_OUT = join(REPO, 'src/chart-examples/webgl-manifest.ts')
if (!dryRun) {
  writeFileSync(
    join(REPO, 'scripts/_webgl_source_map.json'),
    JSON.stringify(Object.fromEntries(sourceMap), null, 2) + '\n'
  )
  const clean = all.map(({ __source, __catIdx, __srcIdx, __regIdx, ...rest }) => rest)
  writeFileSync(outJsonPath, JSON.stringify(clean, null, 2) + '\n')
  const q = (s) => "'" + s + "'"
  const lines = all
    .map((e) => '  {\n    id: ' + q(e.id) + ',\n    title: ' + q(e.title) + ',\n    category: ' + q(e.category) + ',\n    tags: [' + (e.tags ?? []).map(q).join(', ') + '],\n  },')
    .join('\n')
  writeFileSync(
    MANIFEST_OUT,
    '// 由 scripts/gen-webgl-registry.mjs 自动生成（迁移自 curio 示例库），请勿手改。\n'
    + '// 与 src/data/charts/webgl.json 的对齐由 webgl-data.test.ts 锁定。\n'
    + "import type { ChartExampleLocalMeta } from './manifest'\n\n"
    + 'export const webglLocalManifest: ChartExampleLocalMeta[] = [\n' + lines + '\n]\n'
    + 'export const webglLocalIds: Set<string> = new Set(webglLocalManifest.map((m) => m.id))\n'
    + '\n'
    + '// 语义分类展示顺序（gen 的 NEW_CATEGORIES 原样输出）：列表页侧边栏与\n'
    + '// 「全部」视图分组条按此排序，webgl-data.test.ts 锁定其覆盖全部分类。\n'
    + 'export const webglCategoryOrder: string[] = [\n'
    + NEW_CATEGORIES.map((c) => '  ' + q(c) + ',').join('\n')
    + '\n]\n'
  )
}

console.log(`✓ 来源 [${sources.join(', ')}]：${newEntries.length} 条（webgl.json 共 ${all.length} 条${dryRun ? '，dry-run 未写盘' : ''}）`)
console.log(`  组件拷贝 ${copiedComponents.size} 个文件；资产拷贝 ${copiedAssets.size} 个文件`)
if (excluded.length) console.log(`  排除：${excluded.join('、')}`)

/** 组件相对导入的兄弟资源文件跟随拷贝（同 gen-three-registry） */
const SIBLING_EXTS = ['.glsl', '.vert', '.frag', '.comp', '.wgsl', '.js', '.ts', '.json', '.mjs']
function copyRelativeSiblings(compRel, compText, compRoot, toRoot, copied) {
  const specRe = /(?:from\s+|import\s*\(\s*|import\s+)['"](\.\.?\/[^'"]+)['"]/g
  const walk = (dirRel, specRaw, depth) => {
    const base = specRaw.split('?')[0]
    const candidates = SIBLING_EXTS.some((e) => base.endsWith(e)) ? [base] : SIBLING_EXTS.map((e) => base + e)
    for (const spec of candidates) {
      if (spec.endsWith('.vue')) continue
      const fromAbs = join(compRoot, dirRel, spec)
      if (!existsSync(fromAbs) || !statSync(fromAbs).isFile()) continue
      copyFilePreserve(join(dirRel, spec), compRoot, toRoot, copied)
      if (depth < 5 && (spec.endsWith('.ts') || spec.endsWith('.js'))) {
        const subRe = /(?:from\s+|import\s*\(\s*|import\s+)['"](\.\.?\/[^'"]+)['"]/g
        const subText = readFileSync(fromAbs, 'utf8')
        let m2
        while ((m2 = subRe.exec(subText))) walk(join(dirRel, dirname(spec)), m2[1], depth + 1)
      }
    }
  }
  const dirRel = dirname(compRel)
  let m
  while ((m = specRe.exec(compText))) walk(dirRel, m[1], 0)
}
