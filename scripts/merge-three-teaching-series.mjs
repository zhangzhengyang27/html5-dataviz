#!/usr/bin/env node
/**
 * three 库教学系列合并——数据手术（一次性，配合 2026-10-06 重复排查处置③）
 *
 * 用户拍板：earth-lessons 6 条合并为 1 条课程切换；基础教学微差簇激进合并成系列组件。
 * 组件层：新增 6 个合并组件（earth-lessons/render-basics/sceneBasics/rotate-around-axis/
 * basicGeometry/points-lines-index），删除 21 个旧壳组件（由 git rm 完成，不在本脚本内）。
 * 本脚本负责：three.json 删 21 增 6、manifest 重生成、孤儿封面清理。
 *
 * 用法：node scripts/merge-three-teaching-series.mjs [--dry-run]
 */
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const JSON_PATH = join(REPO, 'src/data/charts/three.json')
const MANIFEST_PATH = join(REPO, 'src/chart-examples/three-manifest.ts')
const PUBLIC_DIR = join(REPO, 'public')
const dryRun = process.argv.includes('--dry-run')

// 每个合并组：保留的旧缩略图 + 新条目定义（sortOrder 取组内最小）
const GROUPS = [
  {
    keepThumbOf: '05-country-borders',
    entry: {
      id: 'earth-lessons',
      title: '地球可视化教程（六课合集）',
      description:
        '原六门地球课程（球面国家边界线、铁路线、机场标注、新闻热点、GDP 着色、陆地网格点阵）的壳组件逐字节同构，合并为课程切换合集：GUI 下拉切换课程，每课动态加载对应 earth.js 数据层并绕地球自转展示。',
      category: '地球可视化教程',
      tags: ['Three.js', '地球可视化', '课程切换', '正交相机'],
    },
  },
  {
    keepThumbOf: 'dpr',
    entry: {
      id: 'render-basics',
      title: '渲染基础三讲：像素比·插图·渲染结构',
      description:
        '三种画布配置的对比演示（原 dpr/illustration/renderStructure 三课合并，场景逐字节同构）：设备像素比适配、固定 1 倍像素比、画布不填满容器；GUI 切换讲次，切换时壳层整体重建。',
      category: '基础',
      tags: ['Three.js', '像素比', '画布适配'],
    },
  },
  {
    keepThumbOf: '全屏',
    entry: {
      id: 'sceneBasics',
      title: '基础场景四课：场景·动画·帧率·辅助线',
      description:
        '同一红色长方体场景的递进演示（原全屏/动画/帧率/辅助线四课合并）：基础场景搭建、渲染动画与帧间隔打印、Stats.js 帧率监视面板、AxesHelper 三轴方向（X 红 / Y 绿 / Z 蓝）；GUI 切换课程。',
      category: 'basic',
      tags: ['Three.js', '基础教程', '渲染动画', 'Stats', 'AxesHelper'],
    },
  },
  {
    keepThumbOf: 'rotate01',
    entry: {
      id: 'rotate-around-axis',
      title: '绕轴旋转四法：罗德里格斯·矩阵·坐标面·四元数',
      description:
        '点 A 绕单位轴 u 连续旋转的四种数学实现对比（原 rotate01~04 四课合并，轨迹场景同构）：罗德里格斯公式、旋转矩阵、坐标面约简、四元数 API；GUI 切换解法，渐隐轨迹展示旋转路径。',
      category: '四元数',
      tags: ['Three.js', '四元数', '旋转矩阵', '罗德里格斯公式'],
    },
  },
  {
    keepThumbOf: '几何体',
    entry: {
      id: 'basicGeometry',
      title: '基础几何体总览（含顶点探查）',
      description:
        '五种内置几何体一排展示：Box / Sphere / Cylinder / Plane / Circle（原几何体/自带几何体顶点两课合并）；顶点探查模式为平面增加细分数并把各几何体顶点属性输出到控制台。',
      category: 'basic',
      tags: ['Three.js', '几何体', '顶点数据'],
    },
  },
  {
    keepThumbOf: '点线',
    entry: {
      id: 'points-lines-index',
      title: '点、线与索引绘制',
      description:
        'BufferGeometry 两种顶点组织方式对比（原点线/索引两课合并）：连续顶点（两三角形 6 顶点）vs 索引复用（4 顶点 + index），并展示点 / 线 / 网格三种渲染模式。',
      category: 'basic',
      tags: ['Three.js', 'BufferGeometry', '索引'],
    },
  },
]

const REMOVE_IDS = [
  '05-country-borders', '09-railway-lines', '11-airports', '13-hotnews', '22-gdp-color', '23-land-grid',
  'dpr', 'illustration', 'renderStructure',
  '全屏', '动画', '帧率', '辅助线',
  'rotate01', 'rotate02', 'rotate03', 'rotate04',
  '几何体', '自带几何体顶点',
  '点线', '索引',
]

const data = JSON.parse(readFileSync(JSON_PATH, 'utf8'))
const byId = new Map(data.map((e) => [e.id, e]))
const missing = REMOVE_IDS.filter((id) => !byId.has(id))
if (missing.length) {
  console.error('✗ 待删条目不存在：', missing)
  process.exit(1)
}

// 新条目：字段对齐现有 schema；thumbnail 沿用组内代表课的封面；sortOrder 取组内最小
const now = new Date().toISOString()
const newEntries = GROUPS.map(({ keepThumbOf, entry }) => {
  const rep = byId.get(keepThumbOf)
  const groupIds = new Set(REMOVE_IDS)
  const sortOrder = Math.min(...data.filter((e) => groupIds.has(e.id)).map((e) => e.sortOrder))
  return {
    id: entry.id,
    library: 'three',
    title: entry.title,
    titleEn: null,
    description: entry.description,
    category: entry.category,
    loaderKind: 'local',
    tags: entry.tags,
    difficulty: null,
    sourceUrl: null,
    sortOrder,
    status: 'published',
    requiresGl: false,
    requiresMap: false,
    thumbnail: rep.thumbnail,
    createdAt: now,
    updatedAt: now,
  }
})

const newIds = new Set(newEntries.map((e) => e.id))
const idClash = newEntries.filter((e) => byId.has(e.id) && !REMOVE_IDS.includes(e.id))
if (idClash.length) {
  console.error('✗ 新 id 与现存条目冲突：', idClash.map((e) => e.id))
  process.exit(1)
}

const removed = data.filter((e) => REMOVE_IDS.includes(e.id))
const kept = data.filter((e) => !REMOVE_IDS.includes(e.id))
const all = [...kept, ...newEntries]

// 标题唯一性自检
const titleCount = new Map()
for (const e of all) titleCount.set(e.title, (titleCount.get(e.title) ?? 0) + 1)
const collisions = [...titleCount.entries()].filter(([, c]) => c > 1)

console.log(`删除 ${removed.length} 条，新增 ${newEntries.length} 条：${data.length} → ${all.length} 条`)
console.log(`标题唯一性：${collisions.length === 0 ? '✓' : '✗ ' + collisions.map(([t]) => t).join(' / ')}`)
if (collisions.length) process.exit(1)
if (dryRun) {
  for (const e of newEntries) console.log(`  + ${e.id}〔${e.title}｜${e.category}〕 thumb=${e.thumbnail}`)
  process.exit(0)
}

// ── 写 three.json + manifest（生成器同款模板）────────────────────────────────
writeFileSync(JSON_PATH, JSON.stringify(all, null, 2) + '\n')
const q = (s) => "'" + s + "'"
const lines = all
  .map((e) => '  {\n    id: ' + q(e.id) + ',\n    title: ' + q(e.title) + ',\n    category: ' + q(e.category) + ',\n    tags: [' + e.tags.map(q).join(', ') + '],'
    + (e.globals ? '\n    globals: ' + JSON.stringify(e.globals) + ',' : '') + '\n  },')
  .join('\n')
writeFileSync(
  MANIFEST_PATH,
  '// 由 scripts/gen-three-registry.mjs 自动生成（迁移自 curio 示例库），请勿手改。\n'
  + '// 与 src/data/charts/three.json 的对齐由 three-data.test.ts 锁定。\n'
  + '// 注：2026-10-06 起标题由 scripts/fix-three-titles.mjs 维护、教学系列合并见 merge-three-teaching-series.mjs（curio registry 源已删，gen 不可跑）。\n'
  + "import type { ChartExampleLocalMeta } from './manifest'\n\n"
  + 'export const threeLocalManifest: ChartExampleLocalMeta[] = [\n' + lines + '\n]\n'
  + 'export const threeLocalIds: Set<string> = new Set(threeLocalManifest.map((m) => m.id))\n'
)

// ── 孤儿封面清理：被删条目的封面中，未被保留条目/新条目引用的删除 ────────────────
const keptThumbs = new Set(all.map((e) => e.thumbnail).filter(Boolean))
let orphanDeleted = 0
for (const e of removed) {
  if (!e.thumbnail || keptThumbs.has(e.thumbnail)) continue
  let p
  try { p = decodeURIComponent(e.thumbnail.replace(/^\//, '')) } catch { p = e.thumbnail.replace(/^\//, '') }
  const abs = join(PUBLIC_DIR, p)
  if (existsSync(abs)) {
    unlinkSync(abs)
    orphanDeleted++
  } else {
    console.error(`⚠ 封面文件不存在（跳过删除）：${abs}`)
  }
}
console.log(`✓ 已写盘：three.json + three-manifest.ts；孤儿封面删除 ${orphanDeleted} 个`)
