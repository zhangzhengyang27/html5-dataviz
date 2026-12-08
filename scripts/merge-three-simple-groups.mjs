#!/usr/bin/env node
/**
 * Three 主库简单变体合并（2026-12-08，一次性数据手术）。
 *
 * 把同一技术的简单示例收进一个合集条目，原 SFC 保留为合集内部变体；
 * 仅改 three.json 与 three-manifest.ts，不碰课程 / XR / WebGPU 分区。
 *
 * 用法：node scripts/merge-three-simple-groups.mjs [--dry-run]
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const JSON_PATH = join(REPO, 'src/data/charts/three.json')
const MANIFEST_PATH = join(REPO, 'src/chart-examples/three-manifest.ts')
const dryRun = process.argv.includes('--dry-run')

// 每组：旧 id 集合 + 新条目元信息；缩略图沿用组内代表条目。
const GROUPS = [
  {
    ids: ['webgl_geometry_text', 'webgl_geometry_text_shapes', 'webgl_geometry_text_stroke'],
    entry: {
      id: 'geometry-text-gallery',
      title: '几何文字：3D / 形状 / 描边',
      description:
        '同一套字体与文字几何的三形态对比：TextGeometry 挤出立体文字、ShapeGeometry 文字轮廓面、以及带描边的文字轮廓；顶部切换条切换，原示例的相机与字体加载保持不变。',
      category: '几何与网格',
      tags: ['Three.js', '几何体', '3D文字', 'TextGeometry', '合集'],
      thumbOf: 'webgl_geometry_text',
    },
  },
  {
    ids: ['webgl_geometry_terrain', 'webgl_geometry_terrain_raycast'],
    entry: {
      id: 'terrain-gallery',
      title: '程序化地形：雾化与射线拾取',
      description:
        '同一张程序化高度图地形的两种演示：带雾的第一人称漫游，以及鼠标射线拾取地形点；顶部切换条切换，保留各自的 Stats 面板与交互。',
      category: '几何与网格',
      tags: ['Three.js', '几何体', '地形', '射线拾取', '合集'],
      thumbOf: 'webgl_geometry_terrain',
    },
  },
  {
    ids: ['webgl_materials_envmaps_exr', 'webgl_materials_envmaps_fasthdr', 'webgl_materials_envmaps_hdr'],
    entry: {
      id: 'hdr-environment-gallery',
      title: 'HDR 环境贴图：EXR / FastHDR / HDR',
      description:
        '三种 HDR 全景格式作为 IBL 环境光的对比：EXR、FastHDR 与 HDR；同一套材质/反射场景，切换格式观察动态范围与加载方式的差异。',
      category: '材质与纹理',
      tags: ['Three.js', '材质', 'HDR环境贴图', 'IBL', '合集'],
      thumbOf: 'webgl_materials_envmaps_exr',
    },
  },
  {
    ids: ['webgl_materials_physical_transmission', 'webgl_materials_physical_transmission_alpha'],
    entry: {
      id: 'transmission-gallery',
      title: '透射玻璃：普通与透明背景',
      description:
        '同一透射材质场景的两种背景处理：普通不透明背景与透明背景，便于观察玻璃厚度、折射与 alpha 合成差异；顶部切换条切换。',
      category: '材质与纹理',
      tags: ['Three.js', '材质', '透射', '玻璃', '合集'],
      thumbOf: 'webgl_materials_physical_transmission',
    },
  },
  {
    ids: ['webgl_pmrem_cubemap', 'webgl_pmrem_equirectangular'],
    entry: {
      id: 'pmrem-gallery',
      title: 'PMREM 环境预过滤：立方体 / 全景',
      description:
        'PMREM 预过滤的两种输入源对比：立方体贴图与等距柱状全景图，均生成同一种粗糙度球阵，便于观察环境贴图采样差异。',
      category: '原生 WebGL',
      tags: ['Three.js', 'PMREM', '环境贴图', '预过滤', '合集'],
      thumbOf: 'webgl_pmrem_cubemap',
    },
  },
  {
    ids: ['webgl_panorama_cube', 'webgl_panorama_equirectangular'],
    entry: {
      id: 'panorama-gallery',
      title: '全景投影：立方体 / 等距柱状',
      description:
        '同一全景场景的两种投影输入：立方体六面图与等距柱状图，切换观察球体/立方体上的 UV 接缝与采样差异。',
      category: '原生 WebGL',
      tags: ['Three.js', '全景', '立方体贴图', '等距柱状', '合集'],
      thumbOf: 'webgl_panorama_cube',
    },
  },
  {
    ids: ['webgl_lines_colors', 'webgl_lines_dashed'],
    entry: {
      id: 'line-styles-gallery',
      title: '线条样式：逐段着色 / 虚线',
      description:
        '同一条形线条几何的两种 LineBasicMaterial 用法：逐段顶点着色与虚线；切换观察颜色插值与 dash 参数对线条的影响。',
      category: '几何与网格',
      tags: ['Three.js', '线条', '顶点着色', '虚线', '合集'],
      thumbOf: 'webgl_lines_colors',
    },
  },
  {
    ids: ['webgl_loader_texture_dds', 'webgl_loader_texture_ktx', 'webgl_loader_texture_ktx2'],
    entry: {
      id: 'compressed-textures-gallery',
      title: '压缩纹理：DDS / KTX / KTX2',
      description:
        '三种压缩纹理容器加载同一组贴图的对比：DDS、KTX 与 KTX2；覆盖传统压缩格式与 KTX2 的容器差异，顶部切换条切换。',
      category: '加载与资源',
      tags: ['Three.js', '加载器', '压缩纹理', 'DDS', 'KTX', '合集'],
      thumbOf: 'webgl_loader_texture_dds',
    },
  },
  // 2D 纹理数组三变体暂不合并：基础/帧缓冲数组当前画布为空（采样返回 0），
  // 保留独立条目，待原始示例修复后再评估。
  {
    ids: ['webgl_custom_attributes_points', 'webgl_custom_attributes_points2', 'webgl_custom_attributes_points3'],
    entry: {
      id: 'point-attributes-gallery',
      title: '自定义点属性：点 / 公告板 / AlphaTest',
      description:
        '同一点云几何的三种自定义属性绘制：基础 Points、公告板粒子与 AlphaTest 粒子；切换观察尺寸衰减、朝向和透明裁剪的差异。',
      category: '原生 WebGL',
      tags: ['Three.js', '点云', '自定义属性', '公告板', 'AlphaTest', '合集'],
      thumbOf: 'webgl_custom_attributes_points',
    },
  },
  {
    ids: ['webgl_buffergeometry_instancing', 'webgl_buffergeometry_instancing_billboards'],
    entry: {
      id: 'buffer-instancing-gallery',
      title: '缓冲几何体实例化：三角形 / 公告板',
      description:
        'InstancedBufferGeometry 的两种实例化方式：单三角形实例与公告板实例；切换观察实例矩阵、公告板朝向和绘制调用差异。',
      category: '几何与网格',
      tags: ['Three.js', '缓冲几何体', '实例化', '公告板', '合集'],
      thumbOf: 'webgl_buffergeometry_instancing',
    },
  },
]

const data = JSON.parse(readFileSync(JSON_PATH, 'utf8'))
const byId = new Map(data.map((e) => [e.id, e]))
const removeIds = new Set(GROUPS.flatMap((g) => g.ids))
const missing = [...removeIds].filter((id) => !byId.has(id))
if (missing.length) {
  console.error('✗ 待合并条目不存在：', missing)
  process.exit(1)
}

const now = new Date().toISOString()
const newEntries = GROUPS.map((group) => {
  const rep = byId.get(group.entry.thumbOf)
  const sortOrder = Math.min(...group.ids.map((id) => byId.get(id).sortOrder))
  return {
    id: group.entry.id,
    library: 'three',
    title: group.entry.title,
    titleEn: null,
    description: group.entry.description,
    category: group.entry.category,
    loaderKind: 'local',
    tags: group.entry.tags,
    difficulty: null,
    sourceUrl: null,
    sortOrder,
    status: 'published',
    requiresGl: false,
    requiresMap: false,
    thumbnail: rep.thumbnail,
    createdAt: now,
    updatedAt: now,
    globals: { ASSET_HOST: '/threejs-official/' },
  }
})

const newIds = new Set(newEntries.map((e) => e.id))
const clash = newEntries.filter((e) => byId.has(e.id) && !removeIds.has(e.id))
if (clash.length) {
  console.error('✗ 新 id 与现存条目冲突：', clash.map((e) => e.id))
  process.exit(1)
}

// 在组内首个旧条目处插入合集，保持分类连续成段。
const groupAtFirstId = new Map()
for (const group of GROUPS) groupAtFirstId.set(group.ids[0], newEntries[GROUPS.indexOf(group)])
const all = []
const inserted = new Set()
for (const entry of data) {
  if (groupAtFirstId.has(entry.id)) {
    const merged = groupAtFirstId.get(entry.id)
    all.push(merged)
    inserted.add(merged.id)
  }
  if (!removeIds.has(entry.id)) all.push(entry)
}
if (inserted.size !== newEntries.length) {
  console.error('✗ 插入合集失败：', newEntries.filter((e) => !inserted.has(e.id)).map((e) => e.id))
  process.exit(1)
}

const titleCount = new Map()
for (const e of all) titleCount.set(e.title, (titleCount.get(e.title) ?? 0) + 1)
const collisions = [...titleCount.entries()].filter(([, c]) => c > 1)
if (collisions.length) {
  console.error('✗ 标题冲突：', collisions.map(([t]) => t).join(' / '))
  process.exit(1)
}

console.log(`删除 ${removeIds.size} 条，新增 ${newEntries.length} 条：${data.length} → ${all.length} 条`)
if (dryRun) {
  for (const e of newEntries) console.log(`  + ${e.id}〔${e.title}｜${e.category}｜sort ${e.sortOrder}〕`)
  process.exit(0)
}

writeFileSync(JSON_PATH, JSON.stringify(all, null, 2) + '\n')

// manifest 重新生成：保留 section / globals，顺序与 three.json 一致。
const q = (s) => "'" + s + "'"
const lines = all
  .map((e) => {
    const fields = [
      `    id: ${q(e.id)},`,
      `    title: ${q(e.title)},`,
      `    category: ${q(e.category)},`,
      `    tags: [${e.tags.map(q).join(', ')}],`,
    ]
    if (e.section) fields.push(`    section: ${q(e.section)},`)
    if (e.globals) fields.push(`    globals: ${JSON.stringify(e.globals)},`)
    return `  {\n${fields.join('\n')}\n  },`
  })
  .join('\n')
writeFileSync(
  MANIFEST_PATH,
  '// 由 scripts/gen-three-registry.mjs 自动生成（迁移自 curio 示例库），请勿手改。\n'
  + '// 与 src/data/charts/three.json 的对齐由 three-data.test.ts 锁定。\n'
  + '// 注：2026-10-06 起标题由 scripts/fix-three-titles.mjs 维护；2026-12-08 主库简单变体合并见 merge-three-simple-groups.mjs（curio registry 源已删，gen 不可跑）。\n'
  + "import type { ChartExampleLocalMeta } from './manifest'\n\n"
  + 'export const threeLocalManifest: ChartExampleLocalMeta[] = [\n' + lines + '\n]\n'
  + 'export const threeLocalIds: Set<string> = new Set(threeLocalManifest.map((m) => m.id))\n'
  + '\n/** three 分类教学展示序（从简单到难，侧边栏排序，同 webglCategoryOrder 机制） */\n'
  + 'export const threeCategoryOrder: string[] = ["基础入门", "几何与网格", "材质与纹理", "灯光与阴影", "控制与标注", "动画与粒子", "加载与资源", "着色器与后期", "物理与音频", "原生 WebGL", "WebXR 专题", "WebGPU 专题", "实战与性能"]\n'
)
console.log('✓ 已写盘：three.json + three-manifest.ts')
