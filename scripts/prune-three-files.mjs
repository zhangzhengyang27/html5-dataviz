#!/usr/bin/env node
/**
 * three 库瘦身后的物理文件清理（第二批，保守范围）。
 *
 * 只删两类“按 id 一对一”的文件：
 *   1) 已下架条目的 .vue 组件；
 *   2) 已下架条目的 per-id 缩略图/官方截图（example-thumbs、threejs-official/screenshots）。
 *
 * 共享纹理、模型、HDR、字体、3d-file-server 等资产一律不动——它们可能被保留示例
 * 跨条目引用，需运行时请求画像才能安全裁剪。
 *
 * 例外：webaudio_sandbox.vue 有用户未提交的本地修改，数据已下架但文件与其截图保留，
 * 避免覆盖用户工作。其余 125 个组件可随时 git checkout 恢复。
 *
 * 用法：
 *   node scripts/prune-three-files.mjs --dry-run
 *   node scripts/prune-three-files.mjs --apply
 */
import { readFileSync, readdirSync, statSync, unlinkSync } from 'node:fs'
import { join, dirname, resolve, basename, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CSV_PATH = join(REPO, 'docs/three-prune-list-2026-12-02.csv')
const THREE_DIR = join(REPO, 'src/chart-examples/three')
const IMAGE_DIRS = [
  join(REPO, 'public/example-thumbs'),
  join(REPO, 'public/threejs-official/screenshots'),
]
const apply = process.argv.includes('--apply')
// 用户本地改过的示例：数据下架，但文件与其截图保留
const KEEP_IDS = new Set(['webaudio_sandbox'])

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  const s = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          field += '"'
          i++
        } else quoted = false
      } else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') {
      row.push(field)
      field = ''
    } else if (c === '\r') {
      // ignore
    } else if (c === '\n') {
      row.push(field)
      field = ''
      rows.push(row)
      row = []
    } else field += c
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

const [header, ...rows] = parseCsv(readFileSync(CSV_PATH, 'utf8'))
if (header[0] !== 'bucket' || header[1] !== 'id') throw new Error('CSV 表头不符')
const removedIds = new Set(
  rows
    .filter((r) => ['A1-webgpu-mirror', 'A2-tool', 'B-merge'].includes(r[0]))
    .map((r) => r[1])
)
if (removedIds.size !== 126) throw new Error(`下架集合应为 126，实际 ${removedIds.size}`)

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name)
    if (entry.isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}

const components = walk(THREE_DIR)
  .filter((p) => p.endsWith('.vue'))
  .filter((p) => removedIds.has(basename(p, '.vue')))
  .filter((p) => !KEEP_IDS.has(basename(p, '.vue')))
const images = IMAGE_DIRS.flatMap((d) => walk(d))
  .filter((p) => removedIds.has(basename(p, extname(p))))
  .filter((p) => !KEEP_IDS.has(basename(p, extname(p))))

const bytes = [...components, ...images].reduce((sum, p) => sum + statSync(p).size, 0)
console.log({
  removedIds: removedIds.size,
  keep: [...KEEP_IDS],
  components: components.length,
  images: images.length,
  reclaimMB: +(bytes / 1024 / 1024).toFixed(2),
  apply,
})
if (components.length !== 125) throw new Error(`待删组件应为 125，实际 ${components.length}`)
if (images.length !== 214) throw new Error(`待删图片应为 214，实际 ${images.length}`)

if (!apply) {
  console.log('\n--dry-run：未删除。抽样：')
  for (const p of [...components.slice(0, 3), ...images.slice(0, 3)]) console.log('  ' + p)
  process.exit(0)
}

for (const p of [...components, ...images]) unlinkSync(p)
console.log(`\n已删除 ${components.length} 个组件 + ${images.length} 张图片，约 ${(bytes / 1024 / 1024).toFixed(2)} MB。`)
console.log('共享资产未动；webaudio_sandbox.vue 及其截图保留。')
