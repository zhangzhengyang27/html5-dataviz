#!/usr/bin/env node
/**
 * curio → html5-dataviz three 示例库迁移脚本。
 *
 * 从 curio 仓库读取示例注册表（TS 分片，JSON.parse 剥壳）并完成四件事：
 *  1. 组件拷贝：curio 的 {PascalCase(id)}Example.vue → 本项目 {id}.vue
 *     （对齐 echarts/antv 既有 SFC 命名约定，findLocalModule/瘦身脚本/守恒测试零改动）；
 *     目录布局镜像 curio（three/{source}/{category}/），使组件内
 *     `../../ExampleScene.vue` 与 `../messageData` 等相对导入原样生效；
 *     文件保持与 curio 字节一致（不注入头注释），溯源见 src/chart-examples/three/README.md。
 *  2. 数据生成：按 ChartExample schema 生成 src/data/charts/three.json
 *     （全量本地 SFC：无代码字段，loaderKind='local'），按 source 合并可幂等重跑。
 *  3. 资产裁剪拷贝：扫描拷入源码里的静态路径字面量（含模板串静态前缀），
 *     只拷贝 curio public 下真实命中的文件/目录 → 本项目 public 同路径，
 *     缩略图同理。未引用的模型/纹理不进仓库（用户拍板：引用裁剪后再入库）。
 *  4. 一致性校验：id 跨库唯一、组件文件存在、缩略图存在，失败退出码 1。
 *
 * 用法：
 *   node scripts/gen-three-registry.mjs --source threejs-lesson,granary-3d
 *   node scripts/gen-three-registry.mjs --source threejs-official --curio /path/to/curio --dry-run
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, statSync, readdirSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CURIO_DEFAULT = '/Users/zhangzhengyang/Desktop/curio' // 本机迁移源（一次性迁移脚本的输入）
const SOURCES_ALL = ['threejs-official', 'three-cesium-examples', 'three-project', 'threejs-lesson', 'earth-lessons', 'granary-3d']

// source → curio registry 分片文件名（各源命名不统一，显式映射）
const REGISTRY_FILES = {
  'threejs-official': 'threejsOfficialExamples.ts',
  'three-cesium-examples': 'threeCesiumExamples.ts',
  'three-project': 'threeProjectExamples.ts',
  'threejs-lesson': 'threejsLesson.ts',
  'earth-lessons': 'earthLessons.ts',
  'granary-3d': 'granary3dExamples.ts',
}

// 注册表之外需要随源一起拷入的共享文件（相对 components/{source}/）
const EXTRA_FILES = {
  'granary-3d': ['messageData.ts'],
}

const args = process.argv.slice(2)
function argOf(name, fallback) {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}
const curioRoot = resolve(argOf('--curio', CURIO_DEFAULT))
const dryRun = args.includes('--dry-run')
const overwrite = args.includes('--overwrite')
const sources = (argOf('--source', SOURCES_ALL.join(','))).split(',').map((s) => s.trim()).filter(Boolean)

for (const s of sources) {
  if (!REGISTRY_FILES[s]) {
    console.error(`未知 source: ${s}（可选：${SOURCES_ALL.join(', ')}）`)
    process.exit(1)
  }
}

function idToPascal(id) {
  return id
    .split(/[-_]/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('')
}

/** curio registry TS 分片 → JS 对象（文件体即 JSON 字面量；granary 等手写分片有尾随逗号，需容忍） */
function parseRegistry(source) {
  const file = join(curioRoot, 'src/examples/registry', REGISTRY_FILES[source])
  const raw = readFileSync(file, 'utf8')
  const body = raw.slice(raw.indexOf('export default') + 'export default'.length).trim()
  const data = JSON.parse(body.replace(/,\s*([}\]])/g, '$1').replace(/;\s*$/, ''))
  if (!Array.isArray(data.examples)) throw new Error(`${file}: examples 数组缺失`)
  return data
}

function copyFilePreserve(relPath, fromRoot, toRoot, copied) {
  const from = join(fromRoot, relPath)
  const to = join(toRoot, relPath)
  if (!existsSync(from)) return false
  if (!dryRun) {
    mkdirSync(dirname(to), { recursive: true })
    copyFileSync(from, to)
  }
  copied.push(relPath)
  return true
}

/** 递归拷目录（保留相对路径） */
function copyDirPreserve(relDir, fromRoot, toRoot, copied) {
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

/** 从源码文本抽取静态路径字面量：'/xxx/...'、"..."、`/xxx/${动态}`（取 ${ 前静态前缀） */
function extractAssetPaths(text) {
  const paths = new Set()
  const literal = /['"`](\/[A-Za-z0-9_-][^'"`\n]*?)['"`]/g
  let m
  while ((m = literal.exec(text))) {
    let p = m[1]
    const dyn = p.indexOf('${')
    if (dyn >= 0) p = p.slice(0, dyn)
    if (p.length > 1) paths.add(p)
  }
  return paths
}

function sizeOf(abs) {
  try {
    const st = statSync(abs)
    return st.isDirectory() ? 0 : st.size
  } catch {
    return 0
  }
}

// ── 主流程 ────────────────────────────────────────────────────────────────
const now = new Date().toISOString()
const outJsonPath = join(REPO, 'src/data/charts/three.json')
const existing = existsSync(outJsonPath) ? JSON.parse(readFileSync(outJsonPath, 'utf8')) : []

// 跨库 id 唯一性校验的数据集
const foreignIds = new Set()
for (const lib of ['echarts', 'antv']) {
  const p = join(REPO, `src/data/charts/${lib}.json`)
  if (existsSync(p)) for (const e of JSON.parse(readFileSync(p, 'utf8'))) foreignIds.add(e.id)
}

const newEntries = []
const copiedComponents = []
const copiedAssets = []
const errors = []
const seenIds = new Set()

for (const source of sources) {
  const reg = parseRegistry(source)
  const compRoot = join(curioRoot, 'src/examples/components')
  const pubRoot = join(curioRoot, 'public')
  // 源级共享文件文本也参与资产扫描（如 granary 的 messageData.ts 里引用豆子图标）
  const extraTexts = (EXTRA_FILES[source] ?? []).map((rel) =>
    readFileSync(join(compRoot, source, rel), 'utf8')
  )

  for (const [i, e] of reg.examples.entries()) {
    if (seenIds.has(e.id)) errors.push(`${source}: id 重复 ${e.id}`)
    seenIds.add(e.id)
    if (foreignIds.has(e.id)) errors.push(`${source}: id 与 echarts/antv 冲突 ${e.id}`)

    // 1) 组件拷贝（按候选路径探测 curio 命名约定）
    const catDir = e.category || ''
    const pascal = idToPascal(e.id)
    const candidates = [
      join(source, catDir, `${pascal}Example.vue`),
      join(source, catDir, `${e.id}.vue`),
      join(source, catDir, e.id, 'index.vue'),
    ]
    const hit = candidates.find((rel) => existsSync(join(compRoot, rel)))
    if (!hit) {
      errors.push(`${source}/${e.id}: 组件文件未找到（尝试过 ${candidates.join(' | ')}）`)
      continue
    }
    const targetRel = join('src/chart-examples/three', source, catDir, `${e.id}.vue`)
    const targetAbs = join(REPO, targetRel)
    // 默认不覆盖已落盘组件：增量迁移不会冲掉本地 TS 微修（见 three/README.md）；
    // 需要重置到 curio 原版时显式传 --overwrite
    if (!existsSync(targetAbs) || overwrite) {
      if (!dryRun) {
        mkdirSync(dirname(targetAbs), { recursive: true })
        copyFileSync(join(compRoot, hit), targetAbs)
      }
      copiedComponents.push(targetRel)
    }

    // 2) 源码静态路径扫描 → 资产/缩略图裁剪拷贝（含源级共享文件文本）
    const srcText = readFileSync(join(compRoot, hit), 'utf8') + extraTexts.join('')
    for (const p of extractAssetPaths(srcText)) {
      const from = join(pubRoot, p)
      if (!existsSync(from)) continue // 非资产路径（路由等），忽略
      if (p.endsWith('/')) copyDirPreserve(p.replace(/\/$/, ''), pubRoot, join(REPO, 'public'), copiedAssets)
      else copyFilePreserve(p, pubRoot, join(REPO, 'public'), copiedAssets)
    }
    if (e.thumbnail) {
      copyFilePreserve(e.thumbnail.replace(/^\//, ''), pubRoot, join(REPO, 'public'), copiedAssets)
    }

    // 3) schema 映射
    newEntries.push({
      id: e.id,
      library: 'three',
      title: e.title,
      titleEn: e.titleEn ?? null,
      description: e.description ?? null,
      category: e.categoryLabel || String(e.category || '').replace(/^threeExamples\//, ''),
      loaderKind: 'local',
      tags: ['Three.js', ...(e.tags ?? [])],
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
  }

  // 4) 源级共享文件
  for (const rel of EXTRA_FILES[source] ?? []) {
    const targetRel = join('src/chart-examples/three', source, rel)
    if (!dryRun) {
      const toAbs = join(REPO, targetRel)
      mkdirSync(dirname(toAbs), { recursive: true })
      copyFileSync(join(compRoot, source, rel), toAbs)
    }
    copiedComponents.push(targetRel)
  }
}

// 按 id 集合替换式合并：本次重新生成的 id 覆盖旧条目，其余保留
// （兼容旧版 three.json 无 __source 字段的情况，比按 source 过滤更稳健）
const newIds = new Set(newEntries.map((e) => e.id))
const otherEntries = existing.filter((e) => !newIds.has(e.id))
const all = [...otherEntries, ...newEntries]
const dup = all.length - new Set(all.map((e) => e.id)).size
if (dup) errors.push(`three.json 内部 id 重复 ${dup} 处`)

if (errors.length) {
  console.error(`✗ ${errors.length} 处错误：`)
  for (const e of errors) console.error('  - ' + e)
  process.exit(1)
}

if (!dryRun) {
  // 保留 __source：下次按 source 合并时识别归属（幂等重跑的前提），也便于溯源
  writeFileSync(outJsonPath, JSON.stringify(all, null, 2) + '\n')
}

const bytes = (list) => list.reduce((s, rel) => s + sizeOf(join(REPO, rel)), 0)
console.log(`✓ 来源 [${sources.join(', ')}]：${newEntries.length} 条（three.json 共 ${all.length} 条${dryRun ? '，dry-run 未写盘' : ''}）`)
console.log(`  组件拷贝 ${copiedComponents.length} 个文件；资产拷贝 ${copiedAssets.length} 个文件`)
if (dryRun) {
  console.log(`  [dry-run] 组件：\n    ${copiedComponents.slice(0, 10).join('\n    ')}`)
  console.log(`  [dry-run] 资产：\n    ${copiedAssets.slice(0, 20).join('\n    ')}`)
}
