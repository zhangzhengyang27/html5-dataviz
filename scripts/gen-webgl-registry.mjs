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

/** 空洞描述自动重写：模板句 → 按分类/技术标签生成带信息量的描述 */
const CONTENT_FREE = /通过标准渲染流程呈现|这是一个基于/
function rewriteDescription(e) {
  const d = e.description ?? ''
  if (!CONTENT_FREE.test(d)) return d
  const tech = (e.tags ?? []).filter((t) => t && !/^(原生|WebGL|webgl|Graphics|MyGrapics|CityRealtime)/i.test(t))
  const head = `基于原生 WebGL 的「${e.title}」教学示例`
  return tech.length ? `${head}，运用了 ${tech.slice(0, 4).join('、')} 技术。` : `${head}，演示对应章节的渲染流程。`
}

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

for (const source of sources) {
  const reg = parseRegistry(source)
  for (const [i, e] of reg.examples.entries()) {
    if (EXCLUDE_IDS.has(e.id)) { excluded.push(`${source}/${e.id}`); continue }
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
    for (const p of extractAssetPaths(srcText0, e.globals ?? {})) {
      const from = join(pubRoot, p)
      if (!existsSync(from)) continue
      if (p.endsWith('/')) copyDirPreserve(p.replace(/\/$/, ''), pubRoot, join(REPO, 'public'), copiedAssets)
      else copyFilePreserve(p, pubRoot, join(REPO, 'public'), copiedAssets)
    }
    if (e.thumbnail) {
      const thumbRel = e.thumbnail.replace(/^\//, '')
      if (!copyFilePreserve(thumbRel, pubRoot, join(REPO, 'public'), copiedAssets) && thumbRel.includes('%')) {
        copyFilePreserve(decodeURIComponent(thumbRel), pubRoot, join(REPO, 'public'), copiedAssets)
      }
    }

    const rewrittenDesc = rewriteDescription(e)
    newEntries.push({
      id,
      library: 'webgl',
      title: e.title,
      titleEn: e.titleEn ?? null,
      description: rewrittenDesc,
      category: e.categoryLabel || e.category || '',
      loaderKind: 'local',
      tags: e.tags ?? [],
      difficulty: null,
      sourceUrl: null,
      sortOrder: i,
      status: 'published',
      requiresGl: false,
      requiresMap: false,
      thumbnail: e.thumbnail || null,
      createdAt: now,
      updatedAt: now,
      ...(e.globals ? { globals: e.globals } : {}),
      __source: source,
    })
    sourceMap.set(id, source)
  }
}

const newIds = new Set(newEntries.map((e) => e.id))
// 下架条目顺带从旧数据清除（同 three 版幂等合并语义）
const otherEntries = existing
  .filter((e) => !newIds.has(e.id))
  .filter((e) => !EXCLUDE_IDS.has(e.id))
const all = [...otherEntries, ...newEntries]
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
  const clean = all.map(({ __source, ...rest }) => rest)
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
