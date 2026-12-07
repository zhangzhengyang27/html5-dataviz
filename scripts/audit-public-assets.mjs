#!/usr/bin/env node
/**
 * public/ 静态资产体检：体积构成、可清理候选、动态保护区、重复文件。
 *
 * 用法：node scripts/audit-public-assets.mjs [--json|--list]
 *
 * 判定口径（保守）：
 *  - “已引用” = 文件名/相对路径出现在 src/、根 index.html 与 public/ 文本资产里；
 *  - 文本语料只收 <2MB 的 html/js/css/json/ts/vue/md/gltf/obj/mtl 等，避免把大二进制读进内存；
 *  - “资产内部引用” = 被 public 内 glTF/OBJ/MTL 等文件相对路径引用的贴图、bin，单独保护；
 *  - “动态保护区” = 瓦片金字塔、分片加载（links_ny_0.bin）、按名称拼接的字体/3MF/环境贴图等，
 *    静态字面量无法证明其未被使用，一律不计入可清理候选；
 *  - 因此“可清理候选”只代表静态线索与内部依赖都没有命中，仍需抽样复核；
 *    本脚本只输出清单，不会删除任何文件。
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'public')
const BASE_TEXT_EXT = new Set(['.html', '.htm', '.js', '.mjs', '.css', '.json', '.ts', '.vue', '.md', '.txt'])
// 依赖扫描要额外读 glTF/OBJ/MTL 等“资产描述文件”，它们自身也是文本
const DEP_TEXT_EXT = new Set([...BASE_TEXT_EXT, '.gltf', '.obj', '.mtl', '.wrl', '.dae', '.xml', '.svg'])
const MAX_TEXT = 2 * 1024 * 1024
const HASH_MIN = 64 * 1024
const OUT_JSON = process.argv.includes('--json')
const OUT_LIST = process.argv.includes('--list')

// 运行时按变量拼路径、静态分析无法证伪的目录：只报告，不建议自动删除
const DYNAMIC_PREFIXES = [
  'external-examples/3d-file-server/map/', // {z}/{x}/{y}.png 瓦片金字塔
  'map-geojson/', // ${regionCode}.json
  'threejs-official/fonts/', // 字体切换器按 fontName 拼接文件名
  'threejs-official/models/3mf/', // 3MF 示例按 GUI 选项拼 asset + '.3mf'
  'threejs-official/textures/equirectangular/', // UltraHDR 示例按 resolution 拼 1k/2k/4k
  'threejs-official/models/fbx/', // FBX 模型通过目录 + 名称加载，贴图可能被二进制内部引用
]
// 站点策略文件：即使没有字面量引用也必须保留
const KEEP_FILES = new Set([
  'favicon.ico',
  'favicon.svg',
  'apple-touch-icon.png',
  'og-cover.png',
  'robots.txt',
  // 许可与署名文件：无代码引用属预期
  'fonts/NOTICE.md',
  'threejs-official/models/gltf/LeePerrySmith/LeePerrySmith_License.txt',
])

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}

const publicFiles = walk(publicDir)
const sizeOf = (f) => fs.statSync(f).size
const relOf = (f) => path.relative(publicDir, f).split(path.sep).join('/')

const byDir = new Map()
for (const f of publicFiles) {
  const top = relOf(f).split('/')[0]
  const cur = byDir.get(top) ?? { bytes: 0, files: 0 }
  cur.bytes += sizeOf(f)
  cur.files += 1
  byDir.set(top, cur)
}

// ── 文本语料：提取所有“像文件名”的 token ─────────────────────────────
const textFiles = [...walk(path.join(root, 'src')), ...publicFiles]
const rootIndex = path.join(root, 'index.html')
if (fs.existsSync(rootIndex)) textFiles.push(rootIndex)

const basenames = new Set()
const stems = new Set()
const relPaths = new Set()
const lowerBasenames = new Set()
let corpusBytes = 0

function collectTokens(text) {
  const tokens = text.match(/[\p{L}\p{N}_@%+.,~\-/]+/gu) ?? []
  // 文件名可能含中文或空格：除普通 token 外，再把引号内字符串整体当作路径候选，
  // 否则 "Samba Dancing.fbx" 会被空格拆开而误判未引用。
  for (const q of text.match(/['"`]([^'"`\n]{1,300})['"`]/g) ?? []) {
    tokens.push(q.slice(1, -1))
  }
  return tokens
}

for (const f of textFiles) {
  const ext = path.extname(f).toLowerCase()
  if (!DEP_TEXT_EXT.has(ext)) continue
  if (sizeOf(f) > MAX_TEXT) continue
  const text = fs.readFileSync(f, 'utf8')
  corpusBytes += text.length
  for (const token of collectTokens(text)) {
    const base = token.split('/').pop()
    if (!base) continue
    basenames.add(base)
    lowerBasenames.add(base.toLowerCase())
    // 有的 loader 只写文件名不带扩展名（如 fbx 示例里的 'Samba Dancing'），
    // 仅对长度 >= 6 的名字启用，避免 "1"、"a" 这类短名造成大面积误判。
    const stem = base.replace(/\.[^.]+$/, '')
    if (stem.length >= 6) stems.add(stem)
    relPaths.add(token.replace(/^\/+/, ''))
  }
}

// ── 资产内部引用：glTF 的 uri、MTL 的 map_Kd、OBJ 的 mtllib 等 ─────────
const relSet = new Set(publicFiles.map(relOf))
const internalRefs = new Set()
for (const f of publicFiles) {
  const ext = path.extname(f).toLowerCase()
  if (!DEP_TEXT_EXT.has(ext) || sizeOf(f) > MAX_TEXT) continue
  const text = fs.readFileSync(f, 'utf8')
  const dir = path.posix.dirname(relOf(f))
  for (const token of collectTokens(text)) {
    let clean = token.replace(/\\/g, '/').split(/[?#]/)[0]
    if (!clean || /^(https?:|data:|blob:|#)/.test(clean)) continue
    try {
      clean = decodeURIComponent(clean)
    } catch {
      // 保留原始 token，继续按字面量尝试
    }
    for (const cand of [clean.replace(/^\/+/, ''), path.posix.normalize(path.posix.join(dir, clean))]) {
      if (relSet.has(cand) && cand !== relOf(f)) internalRefs.add(cand)
    }
  }
}

// ── 引用判定 ─────────────────────────────────────────────────────────
const orphans = []
const dynamic = []
const internals = []
for (const f of publicFiles) {
  const rel = relOf(f)
  const base = path.basename(rel)
  const size = sizeOf(f)
  if (KEEP_FILES.has(rel) || DYNAMIC_PREFIXES.some((p) => rel.startsWith(p))) {
    dynamic.push({ rel, bytes: size })
    continue
  }
  if (internalRefs.has(rel)) {
    internals.push({ rel, bytes: size })
    continue
  }
  // 静态资源常用 encodeURIComponent 后的形式写进模板/JSON
  const stem = base.replace(/\.[^.]+$/, '')
  const referenced =
    basenames.has(base) ||
    basenames.has(encodeURIComponent(base)) ||
    lowerBasenames.has(base.toLowerCase()) ||
    relPaths.has(rel) ||
    (stem.length >= 6 && stems.has(stem))
  if (!referenced) orphans.push({ rel, bytes: size })
}
const sum = (list) => list.reduce((s, o) => s + o.bytes, 0)
const orphanBytes = sum(orphans)
const dynamicBytes = sum(dynamic)
const internalBytes = sum(internals)

// ── 重复文件（>=64KB，sha1 分组）────────────────────────────────────
const hashGroups = new Map()
for (const f of publicFiles) {
  const size = sizeOf(f)
  if (size < HASH_MIN) continue
  const hash = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex')
  const cur = hashGroups.get(hash) ?? { size, files: [] }
  cur.files.push(relOf(f))
  hashGroups.set(hash, cur)
}
const dupGroups = [...hashGroups.values()].filter((g) => g.files.length > 1)
const dupWasted = dupGroups.reduce((s, g) => s + g.size * (g.files.length - 1), 0)

const dirs = [...byDir.entries()]
  .map(([dir, v]) => ({
    dir,
    bytes: v.bytes,
    files: v.files,
    orphanBytes: orphans.filter((o) => o.rel.split('/')[0] === dir).reduce((s, o) => s + o.bytes, 0),
    orphanFiles: orphans.filter((o) => o.rel.split('/')[0] === dir).length,
  }))
  .sort((a, b) => b.bytes - a.bytes)

const result = {
  totals: {
    bytes: publicFiles.reduce((s, f) => s + sizeOf(f), 0),
    files: publicFiles.length,
    corpusBytes,
    orphanBytes,
    orphanFiles: orphans.length,
    dynamicFiles: dynamic.length,
    dynamicBytes,
    internalFiles: internals.length,
    internalBytes,
    dupGroups: dupGroups.length,
    dupWasted,
  },
  dirs,
  topOrphans: orphans.sort((a, b) => b.bytes - a.bytes).slice(0, 30),
  dupGroups: dupGroups
    .sort((a, b) => b.size * (b.files.length - 1) - a.size * (a.files.length - 1))
    .slice(0, 15),
}

if (OUT_JSON) {
  console.log(JSON.stringify(result, null, 2))
} else if (OUT_LIST) {
  // 供人工复核/后续删除脚本消费：字节数 \t 路径
  for (const o of orphans.sort((a, b) => b.bytes - a.bytes)) {
    console.log(`${o.bytes}\t${o.rel}`)
  }
} else {
  const mb = (n) => `${(n / 1024 / 1024).toFixed(1)} MB`
  console.log(`public 合计 ${mb(result.totals.bytes)} / ${result.totals.files} 个文件`)
  console.log(`可清理候选 ${result.totals.orphanFiles} 个 / ${mb(orphanBytes)}（已排除动态保护区与资产内部引用）`)
  console.log(`动态保护区 ${result.totals.dynamicFiles} 个 / ${mb(dynamicBytes)}；资产内部引用 ${result.totals.internalFiles} 个 / ${mb(internalBytes)}`)
  console.log(`重复文件 ${dupGroups.length} 组，冗余 ${mb(dupWasted)}`)
  console.log('\n目录               体积        文件    可清理候选')
  for (const d of dirs.slice(0, 12)) {
    console.log(
      `${d.dir.padEnd(18)} ${mb(d.bytes).padStart(9)}  ${String(d.files).padStart(5)}   ${d.orphanFiles} 个 / ${mb(d.orphanBytes)}`
    )
  }
  if (result.topOrphans.length) {
    console.log('\n最大的可清理候选：')
    for (const o of result.topOrphans.slice(0, 10)) console.log(`  ${mb(o.bytes).padStart(9)}  ${o.rel}`)
  }
  if (result.dupGroups.length) {
    console.log('\n重复最多的文件组：')
    for (const g of result.dupGroups.slice(0, 5)) {
      console.log(`  ${mb(g.size)} × ${g.files.length}：${g.files.slice(0, 3).join(' | ')}`)
    }
  }
}
