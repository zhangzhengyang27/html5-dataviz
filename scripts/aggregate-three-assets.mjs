#!/usr/bin/env node
/**
 * 汇总 Three.js 资产画像，输出“本次运行未请求 + 源码未引用”的候选清单。
 *
 * 只读：不删除任何文件。默认打印摘要；--csv <path> 写明细。
 * 判定分三档，避免把 basename 撞名当成强引用：
 *   strong  = 源码出现完整相对路径，或最后两级路径
 *   weak    = 只出现文件名（可能是同名资源，不能单独作为保留依据）
 *   none    = 源码里完全没出现
 *
 * 用法：
 *   node scripts/aggregate-three-assets.mjs
 *   node scripts/aggregate-three-assets.mjs --csv docs/three-asset-candidates-2026-12-02.csv
 */
import { readFile, writeFile } from 'node:fs/promises'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, extname } from 'node:path'

const AUDIT_FILE = process.env.AUDIT_FILE ?? '/tmp/three-asset-audit/requests.jsonl'
const ROOTS = [
  'public/threejs-official',
  'public/external-examples',
  'public/three-project',
  'public/granary-3d',
]
const REMOVED_IDS = existsSync('/tmp/removed-three-ids.json')
  ? new Set(JSON.parse(readFileSync('/tmp/removed-three-ids.json', 'utf8')))
  : new Set()

const args = process.argv.slice(2)
const csvArg = args.indexOf('--csv')
const csvPath = csvArg > -1 ? args[csvArg + 1] : null

function walk(root) {
  const out = []
  const stack = [root]
  while (stack.length) {
    const dir = stack.pop()
    for (const name of readdirSync(dir)) {
      const p = join(dir, name)
      const st = statSync(p)
      if (st.isDirectory()) stack.push(p)
      else out.push({ path: p, size: st.size })
    }
  }
  return out
}

function decodePath(p) {
  try { return decodeURIComponent(p) } catch { return p }
}

const rawRows = []
for (const line of (await readFile(AUDIT_FILE, 'utf8')).trim().split('\n')) {
  if (!line) continue
  try { rawRows.push(JSON.parse(line)) } catch { /* ignore */ }
}
// 失败条目会被补跑，同一 id 可能有多行；成功行优先，避免重复计数。
const byId = new Map()
for (const row of rawRows) {
  const prev = byId.get(row.id)
  if (!prev || (!prev.ok && row.ok)) byId.set(row.id, row)
}
const rows = [...byId.values()]
const okRows = rows.filter((r) => r.ok)
const failedRows = rows.filter((r) => !r.ok)
const requested = new Set()
for (const row of okRows) {
  for (const a of row.assets) {
    requested.add(a.path)
    requested.add(decodePath(a.path))
  }
}

// 源码语料：保留示例组件、数据、manifest、说明，以及 public 下的文本脚本。
// 二进制模型/贴图不读，避免把字节流当字符串。
const TEXT_EXT = new Set(['.vue', '.ts', '.js', '.mjs', '.json', '.md', '.html', '.css', '.txt', '.gltf'])
const corpus = []
function collectText(root) {
  if (!existsSync(root)) return
  for (const f of walk(root)) {
    if (!TEXT_EXT.has(extname(f.path).toLowerCase())) continue
    if (f.size > 2 * 1024 * 1024) continue
    try { corpus.push(readFileSync(f.path, 'utf8')) } catch { /* ignore */ }
  }
}
// 只读 src：public 内的 JS 由运行时请求画像覆盖；全量读 public 文本会拖慢数分钟。
collectText('src')
const corpusText = corpus.join('\n')
// 把源码切成“路径样 token”放进 Set，避免对 7000 个文件逐个跑 15MB 的 includes（O(n*m)）。
const refTokens = new Set()
const baseTokens = new Set()
for (const token of corpusText.match(/[A-Za-z0-9_@./%+\-()\u4e00-\u9fa5]+\.[A-Za-z0-9]{2,5}/g) ?? []) {
  refTokens.add(token)
  baseTokens.add(token.split('/').pop())
}

const inventory = []
for (const root of ROOTS) {
  if (!existsSync(root)) continue
  for (const f of walk(root)) {
    const rel = relative('public', f.path).replaceAll('\\', '/')
    const url = '/' + rel
    const urlEncoded = '/' + rel.split('/').map((s) => encodeURIComponent(s)).join('/')
    const parts = rel.split('/')
    const last2 = parts.slice(-2).join('/')
    const base = parts.at(-1)
    const isRequested = requested.has(url) || requested.has(urlEncoded) || requested.has(decodePath(urlEncoded))
    const strong = refTokens.has(rel) || refTokens.has('/' + rel) || refTokens.has(last2) || refTokens.has('/' + last2)
    const weak = !!base && baseTokens.has(base)
    const removedIdMatch = parts.some((p) => REMOVED_IDS.has(p.replace(/\.[^.]+$/, '')))
    const isThumbnail = /\/(screenshots|threeExamples)\//.test(url) && /\.(jpe?g|png|webp)$/i.test(url)
    inventory.push({
      rel,
      size: f.size,
      requested: isRequested,
      staticStrong: strong,
      staticWeak: weak,
      removedIdMatch,
      isThumbnail,
    })
  }
}

const candidates = inventory.filter((x) => !x.isThumbnail && !x.requested && !x.staticStrong)
const safe = candidates.filter((x) => !x.isThumbnail && !x.staticWeak)
const candidateSet = new Set(candidates)
const safeSet = new Set(safe)
const byGroup = new Map()
for (const x of inventory) {
  const group = x.rel.split('/').slice(0, 2).join('/')
  const g = byGroup.get(group) ?? { group, files: 0, size: 0, unrequested: 0, candidate: 0, safe: 0 }
  g.files++
  g.size += x.size
  if (!x.requested) g.unrequested++
  if (candidateSet.has(x)) g.candidate++
  if (safeSet.has(x)) g.safe++
  byGroup.set(group, g)
}

const fmt = (n) => (n / 1024 / 1024).toFixed(1) + ' MB'
console.log(`审计行 ${rows.length}，成功 ${okRows.length}，失败 ${failedRows.length}`)
console.log(`磁盘文件 ${inventory.length}，${fmt(inventory.reduce((s, x) => s + x.size, 0))}`)
console.log(`请求到 ${inventory.filter((x) => x.requested).length} 个，${fmt(inventory.filter((x) => x.requested).reduce((s, x) => s + x.size, 0))}`)
console.log(`未请求 ${inventory.filter((x) => !x.requested).length} 个，${fmt(inventory.filter((x) => !x.requested).reduce((s, x) => s + x.size, 0))}`)
console.log(`候选（未请求 + 无强引用）${candidates.length} 个，${fmt(candidates.reduce((s, x) => s + x.size, 0))}`)
console.log(`保守候选（再排除 basename 弱引用）${safe.length} 个，${fmt(safe.reduce((s, x) => s + x.size, 0))}`)
if (failedRows.length) console.log(`⚠ 有 ${failedRows.length} 条失败，差集会偏大；先补跑失败条目再删。`)

console.log('\n分组（按体积）：')
for (const g of [...byGroup.values()].sort((a, b) => b.size - a.size).slice(0, 20)) {
  console.log(`${g.group}\t${fmt(g.size)}\t文件${g.files}\t未请求${g.unrequested}\t候选${g.candidate}\t保守${g.safe}`)
}

console.log('\n最大保守候选：')
for (const x of safe.sort((a, b) => b.size - a.size).slice(0, 30)) {
  console.log(`${fmt(x.size)}\t${x.rel}${x.removedIdMatch ? '\t[removed-id]' : ''}`)
}

if (csvPath) {
  const header = 'path,size_bytes,size_mb,requested,static_strong,static_weak,removed_id_match,candidate,conservative,thumbnail\n'
  const body = inventory
    .sort((a, b) => b.size - a.size)
    .map((x) => [
      `"${x.rel}"`,
      x.size,
      (x.size / 1024 / 1024).toFixed(3),
      x.requested,
      x.staticStrong,
      x.staticWeak,
      x.removedIdMatch,
      candidateSet.has(x),
      safeSet.has(x),
      x.isThumbnail,
    ].join(','))
    .join('\n')
  await writeFile(csvPath, header + body + '\n')
  console.log(`\nCSV: ${csvPath}`)
}
