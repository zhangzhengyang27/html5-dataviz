#!/usr/bin/env node
/**
 * three 库瘦身执行脚本（数据手术，一次性）。
 *
 * 输入是已确认的 docs/three-prune-list-2026-12-02.csv：
 *   A1/A2/B → 从 three.json + three-manifest.ts 移除（组件与资产保留在 git）
 *   C-course / C-xr → 保留，写入 section: 'course' | 'xr'
 *
 * 口径断言：移除 126（78 镜像 + 28 工具页 + 20 合并），分区 155（129 课程 + 26 XR），
 * 数据侧保留 845（主库 690 + 课程 129 + XR 26）。任何漂移直接失败。
 *
 * 用法：
 *   node scripts/prune-three-library.mjs --dry-run   # 只打印计划
 *   node scripts/prune-three-library.mjs             # 写入
 *
 * 注意：不删除 .vue / 贴图 / 模型；需要物理清理时另跑资产引用裁剪。
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const JSON_PATH = join(REPO, 'src/data/charts/three.json')
const MANIFEST_PATH = join(REPO, 'src/chart-examples/three-manifest.ts')
const CSV_PATH = join(REPO, 'docs/three-prune-list-2026-12-02.csv')
const dryRun = process.argv.includes('--dry-run')

function parseCsv(text) {
  const s = text.replace(/^\uFEFF/, '')
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          field += '"'
          i++
        } else {
          quoted = false
        }
      } else {
        field += c
      }
    } else if (c === '"') {
      quoted = true
    } else if (c === ',') {
      row.push(field)
      field = ''
    } else if (c === '\r') {
      // 忽略 CR，兼容 CRLF
    } else if (c === '\n') {
      row.push(field)
      field = ''
      rows.push(row)
      row = []
    } else {
      field += c
    }
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

const csvRows = parseCsv(readFileSync(CSV_PATH, 'utf8'))
const header = csvRows.shift()
const expectedHeader = ['bucket', 'id', 'title', 'category', 'source', 'action', 'target', 'reason']
if (JSON.stringify(header) !== JSON.stringify(expectedHeader)) {
  throw new Error(`CSV 表头不符：${JSON.stringify(header)}`)
}
const col = Object.fromEntries(expectedHeader.map((k, i) => [k, i]))

const removeIds = new Set()
const sectionById = new Map()
const counts = { A1: 0, A2: 0, B: 0, course: 0, xr: 0 }
for (const row of csvRows) {
  if (!row.length) continue
  const bucket = row[col.bucket]
  const id = row[col.id]
  if (!id) throw new Error(`CSV 行缺少 id：${row.join('|')}`)
  if (bucket === 'A1-webgpu-mirror' || bucket === 'A2-tool' || bucket === 'B-merge') {
    removeIds.add(id)
    counts[bucket === 'A1-webgpu-mirror' ? 'A1' : bucket === 'A2-tool' ? 'A2' : 'B']++
  } else if (bucket === 'C-course') {
    sectionById.set(id, 'course')
    counts.course++
  } else if (bucket === 'C-xr') {
    sectionById.set(id, 'xr')
    counts.xr++
  } else {
    throw new Error(`未知 bucket：${bucket}`)
  }
}

const expectedCounts = { A1: 78, A2: 28, B: 20, course: 129, xr: 26 }
for (const [k, v] of Object.entries(expectedCounts)) {
  if (counts[k] !== v) throw new Error(`口径漂移：${k} expected ${v}, got ${counts[k]}`)
}
if (removeIds.size !== 126) throw new Error(`移除集合应为 126，实际 ${removeIds.size}`)
if (sectionById.size !== 155) throw new Error(`分区集合应为 155，实际 ${sectionById.size}`)
for (const id of removeIds) {
  if (sectionById.has(id)) throw new Error(`条目同时被移除与分区：${id}`)
}

const data = JSON.parse(readFileSync(JSON_PATH, 'utf8'))
const allIds = new Set(data.map((e) => e.id))
for (const id of [...removeIds, ...sectionById.keys()]) {
  if (!allIds.has(id)) throw new Error(`CSV 中的 id 不在 three.json：${id}`)
}

const pruned = data
  .filter((e) => !removeIds.has(e.id))
  .map((e) => (sectionById.has(e.id) ? { ...e, section: sectionById.get(e.id) } : e))
const prunedCourse = pruned.filter((e) => e.section === 'course').length
const prunedXr = pruned.filter((e) => e.section === 'xr').length
const prunedMain = pruned.length - prunedCourse - prunedXr
console.log('数据侧：', {
  before: data.length,
  after: pruned.length,
  main: prunedMain,
  course: prunedCourse,
  xr: prunedXr,
  removed: removeIds.size,
})
if (pruned.length !== 845 || prunedMain !== 690 || prunedCourse !== 129 || prunedXr !== 26) {
  throw new Error('数据侧结果与口径不符')
}

// ── manifest：按对象块删/加字段，保持原有顺序与格式 ─────────────────────────
const manifestText = readFileSync(MANIFEST_PATH, 'utf8')
const blockRe = /^ {2}\{\n[\s\S]*?\n {2}\},$/gm
const blocks = [...manifestText.matchAll(blockRe)]
if (blocks.length !== data.length) {
  throw new Error(`manifest 块数 ${blocks.length} != three.json ${data.length}`)
}
const keptBlocks = []
for (const match of blocks) {
  const block = match[0]
  const id = block.match(/\n {4}id: '([^']+)'/)?.[1]
  if (!id) throw new Error(`manifest 块缺少 id：${block.slice(0, 80)}`)
  if (removeIds.has(id)) continue
  const section = sectionById.get(id)
  keptBlocks.push(
    section ? block.replace(/\n {2}\},$/, `\n    section: '${section}',\n  },`) : block
  )
}
console.log('manifest：', { before: blocks.length, after: keptBlocks.length })

if (dryRun) {
  console.log('dry-run：未写入')
  console.log('移除示例：', [...removeIds].slice(0, 5).join(', '), '…')
  console.log(
    '分区示例：',
    [...sectionById.entries()]
      .slice(0, 5)
      .map(([id, s]) => `${id}:${s}`)
      .join(', '),
    '…'
  )
  process.exit(0)
}

// JSON：保持 2 空格缩进 + 末尾换行
writeFileSync(JSON_PATH, JSON.stringify(pruned, null, 2) + '\n')

// manifest：保留数组前后文本，只替换数组内容，并补一条变更注记
const arrayStart = manifestText.indexOf('[\n', manifestText.indexOf('threeLocalManifest'))
if (arrayStart < 0) throw new Error('未找到 threeLocalManifest 数组')
const arrayEnd = manifestText.indexOf('\n]', arrayStart)
if (arrayEnd < 0) throw new Error('未找到 threeLocalManifest 数组结束')
const before = manifestText.slice(0, arrayStart + 2)
const after = manifestText.slice(arrayEnd)
let nextManifest = before + keptBlocks.join('\n') + after
const note =
  '// 2026-12-02 瘦身：下架 106（78 WebGPU 镜像 + 28 工具页）+ 合并 20；课程 129 / XR 26 加 section 分区。清单见 docs/THREE-PRUNE-LIST-2026-12-02.html。\n'
const firstImport = nextManifest.indexOf('import type { ChartExampleLocalMeta }')
nextManifest = nextManifest.slice(0, firstImport) + note + nextManifest.slice(firstImport)
writeFileSync(MANIFEST_PATH, nextManifest)

console.log('已写入：', JSON_PATH)
console.log('已写入：', MANIFEST_PATH)
