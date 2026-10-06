#!/usr/bin/env node
/**
 * three 库重复条目排查（一次性审计脚本，改自 audit-webgl-duplicates.mjs）
 * 四层信号：
 *  1) 代码精确重复：.vue 归一化（去注释/空白）后 md5 分组
 *  2) 代码近似重复：行集合 Jaccard ≥ 阈值（默认 0.72）的对，并查集合并成簇
 *  3) 封面图像近似：dHash 64bit，Hamming ≤ 8 视为近似图
 *  4) 标题/ID 家族：titleEn 词集 Jaccard ≥ 0.6 的对（informational，官方示例同族命名）
 * 用法：node scripts/audit-three-duplicates.mjs [--code-threshold 0.72]
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const THREE_DIR = join(REPO, 'src/chart-examples/three')
const DATA = JSON.parse(readFileSync(join(REPO, 'src/data/charts/three.json'), 'utf8'))
const PUBLIC_DIR = join(REPO, 'public')
const EXCLUDE_PARTS = ['shared', 'stage', 'vendor', 'metadata']

// ── 收集所有 .vue 文件（排除壳层与共享目录）──────────────────────────────────
function walkVue(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) {
      if (!EXCLUDE_PARTS.includes(name)) walkVue(p, out)
    } else if (name.endsWith('.vue')) out.push(p)
  }
  return out
}
const allVue = walkVue(THREE_DIR).filter((p) => !/ExampleScene\.vue$/.test(p))

// id → 文件：/three/.../{id}.vue 精确尾匹配（与 findLocalModule 同规则）
const fileById = new Map()
for (const entry of DATA) {
  const hit = allVue.find((p) => p.endsWith(`/${entry.id}.vue`))
  if (hit) fileById.set(entry.id, hit)
}
const unmatched = DATA.filter((e) => !fileById.has(e.id)).map((e) => e.id)
if (unmatched.length) console.error('!! 未匹配到组件文件的条目:', unmatched)

// ── 归一化：去 HTML 注释/JS 注释/空白 ─────────────────────────────────────────
function normalizeVue(src) {
  return src
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1')
    .replace(/\s+/g, '')
    .toLowerCase()
}

// ── 1) 精确重复 ──────────────────────────────────────────────────────────────
const hashGroups = new Map()
for (const [id, file] of fileById) {
  const norm = normalizeVue(readFileSync(file, 'utf8'))
  const h = createHash('md5').update(norm).digest('hex')
  if (!hashGroups.has(h)) hashGroups.set(h, [])
  hashGroups.get(h).push(id)
}
const exactGroups = [...hashGroups.values()].filter((g) => g.length > 1)

// ── 2) 近似重复（Jaccard on 归一化行的集合） ─────────────────────────────────
function lineSet(src) {
  const lines = src
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((l) => l.replace(/\s+/g, '').trim())
    .filter((l) => l.length > 4 && !/^(template|script|style|\/script|\/template|<script|<template|<style|<\/?[a-z-]+>|<\/?div|import |from |export default|const props|defineProps)/.test(l))
  return new Set(lines)
}
const idList = [...fileById.keys()]
const sets = new Map()
for (const id of idList) sets.set(id, lineSet(readFileSync(fileById.get(id), 'utf8')))

const args = process.argv.slice(2)
const threshold = Number(args[args.indexOf('--code-threshold') + 1] || 0.72)

const parent = new Map(idList.map((id) => [id, id]))
function find(x) { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x) } return x }
function union(a, b) { parent.set(find(a), find(b)) }

const simPairs = []
for (let i = 0; i < idList.length; i++) {
  for (let j = i + 1; j < idList.length; j++) {
    const A = sets.get(idList[i]); const B = sets.get(idList[j])
    if (!A.size || !B.size) continue
    // 尺寸剪枝：Jaccard 上限 = |A∩B|/max(|A|,|B|)，先看交集下界
    const [small, large] = A.size < B.size ? [A, B] : [B, A]
    const maxPossible = small.size / large.size
    if (maxPossible < threshold) continue
    let inter = 0
    for (const l of small) if (large.has(l)) inter++
    const jaccard = inter / (A.size + B.size - inter)
    if (jaccard >= threshold) {
      simPairs.push([idList[i], idList[j], jaccard])
      union(idList[i], idList[j])
    }
  }
}
const nearClusters = new Map()
for (const id of idList) {
  const root = find(id)
  if (!nearClusters.has(root)) nearClusters.set(root, new Set())
  nearClusters.get(root).add(id)
}
const nearGroups = [...nearClusters.values()].filter((g) => g.size > 1).map((g) => [...g])

// 簇内两两相似度最大值（报告用）
function maxSim(ids) {
  let best = 0; let pair = null
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      const hit = simPairs.find(([a, b]) => (a === ids[i] && b === ids[j]) || (a === ids[j] && b === ids[i]))
      if (hit && hit[2] > best) { best = hit[2]; pair = hit }
    }
  return { best, pair }
}

// ── 3) 封面 dHash ────────────────────────────────────────────────────────────
let sharp = null
try { sharp = (await import('sharp')).default } catch { /* 图像层跳过 */ }
const dhash = new Map()
if (sharp) {
  for (const entry of DATA) {
    if (!entry.thumbnail) continue
    const p = join(PUBLIC_DIR, decodeURIComponent(entry.thumbnail.replace(/^\//, '')))
    if (!existsSync(p)) continue
    try {
      const { data } = await sharp(p).resize(9, 8).grayscale().raw().toBuffer({ resolveWithObject: true })
      let bits = 0n
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          const idx = y * 9 + x
          if (data[idx] > data[idx + 1]) bits |= 1n << BigInt(y * 8 + x)
        }
      dhash.set(entry.id, bits)
    } catch { /* 单张失败忽略 */ }
  }
}
function hamming(a, b) {
  let x = a ^ b; let c = 0
  while (x) { c += Number(x & 1n); x >>= 1n }
  return c
}
const thumbPairs = []
const thumbIds = [...dhash.keys()]
for (let i = 0; i < thumbIds.length; i++)
  for (let j = i + 1; j < thumbIds.length; j++) {
    const d = hamming(dhash.get(thumbIds[i]), dhash.get(thumbIds[j]))
    if (d <= 8) thumbPairs.push([thumbIds[i], thumbIds[j], d])
  }
const thumbParent = new Map(thumbIds.map((id) => [id, id]))
for (const [a, b] of thumbPairs) { thumbParent.set(findT(a), findT(b)); }
function findT(x) { while (thumbParent.get(x) !== x) { thumbParent.set(x, thumbParent.get(thumbParent.get(x))); x = thumbParent.get(x) } return x }
const thumbClusters = new Map()
for (const id of thumbIds) {
  const r = findT(id)
  if (!thumbClusters.has(r)) thumbClusters.set(r, new Set())
  thumbClusters.get(r).add(id)
}
const thumbGroups = [...thumbClusters.values()].filter((g) => g.size > 1).map((g) => [...g].sort())

// ── 4) 标题家族（titleEn 词集 Jaccard ≥ 0.6）────────────────────────────────
const STOP = new Set(['webgl', 'webgpu', 'with', 'and', 'the', 'of', 'a', 'an'])
function titleTokens(e) {
  const t = (e.titleEn || e.title || '').toLowerCase()
  return new Set(t.split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w)))
}
const tokById = new Map(DATA.map((e) => [e.id, titleTokens(e)]))
const titleParent = new Map(DATA.map((e) => [e.id, e.id]))
function findS(x) { while (titleParent.get(x) !== x) { titleParent.set(x, titleParent.get(titleParent.get(x))); x = titleParent.get(x) } return x }
const titlePairList = []
for (let i = 0; i < DATA.length; i++)
  for (let j = i + 1; j < DATA.length; j++) {
    const A = tokById.get(DATA[i].id), B = tokById.get(DATA[j].id)
    if (!A.size || !B.size) continue
    let inter = 0
    for (const w of A) if (B.has(w)) inter++
    const jac = inter / (A.size + B.size - inter)
    if (jac >= 0.6) { titlePairList.push([DATA[i].id, DATA[j].id, jac]); titleParent.set(findS(DATA[i].id), findS(DATA[j].id)) }
  }
const titleClusters = new Map()
for (const e of DATA) {
  const r = findS(e.id)
  if (!titleClusters.has(r)) titleClusters.set(r, [])
  titleClusters.get(r).push(e.id)
}
const titleGroups = [...titleClusters.values()].filter((g) => g.length > 1)

// ── 报告 ─────────────────────────────────────────────────────────────────────
const meta = new Map(DATA.map((e) => [e.id, e]))
const fmt = (id) => {
  const m = meta.get(id)
  return `${id}〔${m?.title ?? '?'}｜${m?.category ?? '?'}〕`
}

console.log(`\n===== 总量 ${DATA.length} 条，匹配组件 ${fileById.size} 个 =====`)

console.log(`\n### 1) 代码精确重复：${exactGroups.length} 组`)
for (const g of exactGroups) console.log('  ' + g.map(fmt).join('\n  ↔ '))

console.log(`\n### 2) 代码近似重复（Jaccard ≥ ${threshold}）：${nearGroups.length} 簇，涉及 ${nearGroups.reduce((s, g) => s + g.length, 0)} 条`)
for (const g of nearGroups.sort((a, b) => b.length - a.length)) {
  const { best, pair } = maxSim(g)
  console.log(`  簇(${g.length}, max=${best.toFixed(2)}${pair ? ` ${pair[0]}↔${pair[1]}` : ''}):`)
  for (const id of g.sort()) console.log(`    - ${fmt(id)}`)
}

console.log(`\n### 3) 封面图像近似（dHash ≤ 8）：${thumbGroups.length} 簇（sharp ${sharp ? '可用' : '不可用，本层跳过'}）`)
for (const g of thumbGroups.sort((a, b) => b.length - a.length).slice(0, 40)) {
  console.log(`  簇(${g.length}): ${g.join(' | ')}`)
}

console.log(`\n### 4) 标题家族（titleEn 词集 Jaccard ≥ 0.6）：${titleGroups.length} 组`)
for (const g of titleGroups.sort((a, b) => b.length - a.length).slice(0, 60)) {
  console.log(`  ${g.map((id) => `${id}〔${meta.get(id)?.title}〕`).join(' | ')}`)
}

// 交叉：代码近簇 ∩ 封面近簇 → 强信号
if (sharp) {
  const nearSet = new Set(nearGroups.flat())
  const strong = thumbGroups.filter((g) => g.filter((id) => nearSet.has(id)).length >= 2)
  console.log(`\n### 5) 强信号（代码近似簇内成员又落在封面近似簇）：${strong.length} 簇`)
  for (const g of strong.slice(0, 30)) console.log(`  ${g.join(' | ')}`)
}
