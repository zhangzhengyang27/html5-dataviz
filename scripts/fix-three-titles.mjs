#!/usr/bin/env node
/**
 * three 库标题修复应用脚本（配合 three-title-fixes.mjs 使用，一次性）
 *
 * 1. 按 TITLE_FIXES 改写 three.json 的 title 字段（其余字段零触碰）
 * 2. 镜像对（webgl_X↔webgpu_X 后缀配对 + EXTRA_MIRRORS）：webgpu 侧继承
 *    webgl 侧新基名并加「（WebGPU 版）」——关联标记，替代删除合并
 * 3. 按三条一致性断言自检：全库标题唯一 / 条目数不变 / 镜像对两侧标题成对
 * 4. 按生成器同款模板重生成 three-manifest.ts（title 与 three.json 锁同，见
 *    three-data.test.ts「manifest 元信息与 three.json 一致」）
 *
 * 用法：node scripts/fix-three-titles.mjs [--dry-run]
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { TITLE_FIXES, EXTRA_MIRRORS } from './three-title-fixes.mjs'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const JSON_PATH = join(REPO, 'src/data/charts/three.json')
const MANIFEST_PATH = join(REPO, 'src/chart-examples/three-manifest.ts')
const dryRun = process.argv.includes('--dry-run')

const data = JSON.parse(readFileSync(JSON_PATH, 'utf8'))
const byId = new Map(data.map((e) => [e.id, e]))

// ── 0) 映射健康检查：未知 id / 缺失 id ────────────────────────────────────────
const unknownIds = Object.keys(TITLE_FIXES).filter((id) => !byId.has(id))
if (unknownIds.length) {
  console.error('✗ TITLE_FIXES 含数据中不存在的 id：', unknownIds)
  process.exit(1)
}

// ── 1) 镜像对全量清单：webgpu_ 后缀自动配对 + EXTRA_MIRRORS ──────────────────
const idSet = new Set(data.map((e) => e.id))
const mirrorPairs = new Map() // mirrorId → baseId
for (const e of data) {
  if (e.id.startsWith('webgpu_') && idSet.has('webgl_' + e.id.slice(7))) {
    mirrorPairs.set(e.id, 'webgl_' + e.id.slice(7))
  }
}
for (const [baseId, mirrorId] of EXTRA_MIRRORS) {
  if (!byId.has(baseId) || !byId.has(mirrorId)) {
    console.error(`✗ EXTRA_MIRRORS 引用不存在的 id：${baseId} / ${mirrorId}`)
    process.exit(1)
  }
  mirrorPairs.set(mirrorId, baseId)
}

// ── 2) 计算新标题：显式映射 → 镜像继承 ────────────────────────────────────────
const nextTitle = new Map()
for (const e of data) nextTitle.set(e.id, TITLE_FIXES[e.id] ?? e.title)
for (const [mirrorId, baseId] of mirrorPairs) {
  nextTitle.set(mirrorId, nextTitle.get(baseId) + '（WebGPU 版）')
}

// ── 3) 自检 ──────────────────────────────────────────────────────────────────
let renamed = 0
for (const e of data) if (nextTitle.get(e.id) !== e.title) renamed++

const titleCount = new Map()
for (const e of data) {
  const t = nextTitle.get(e.id)
  titleCount.set(t, (titleCount.get(t) ?? 0) + 1)
}
const collisions = [...titleCount.entries()].filter(([, c]) => c > 1)

const mirrorBroken = [...mirrorPairs]
  .map(([m, b]) => [m, b, nextTitle.get(m), nextTitle.get(b)])
  .filter(([, b, mt, bt]) => mt !== bt + '（WebGPU 版）')

// 镜像基名不得残留裸英文（继承链的上游是 webgl 侧显式映射）
const rawLeft = [...mirrorPairs.values()]
  .map((id) => byId.get(id))
  .filter((e) => /^three\.?j?s?/i.test(nextTitle.get(e.id) ?? ''))

console.log(`条目 ${data.length}｜改名 ${renamed}｜镜像对 ${mirrorPairs.size}`)
console.log(`标题唯一性：${collisions.length === 0 ? '✓ 无重名' : '✗ ' + collisions.length + ' 组重名'}`)
for (const [t, c] of collisions.slice(0, 20)) console.log(`   「${t}」×${c}`)
if (mirrorBroken.length) {
  console.log(`✗ 镜像关系断裂 ${mirrorBroken.length} 对`)
  for (const [m, b, mt, bt] of mirrorBroken.slice(0, 10)) console.log(`   ${m}「${mt}」≠ ${b}「${bt}」+ 后缀`)
} else console.log('镜像关系：✓ 全部成对')
if (rawLeft.length) {
  console.log(`⚠ 镜像基名仍为裸英文 ${rawLeft.length} 条：`, rawLeft.map((e) => e.id).join(', '))
}

if (collisions.length || mirrorBroken.length) process.exit(1)
if (dryRun) {
  console.log('\n[dry-run] 改名抽样（前 30）：')
  let shown = 0
  for (const e of data) {
    if (nextTitle.get(e.id) === e.title) continue
    console.log(`   ${e.id}：${e.title} → ${nextTitle.get(e.id)}`)
    if (++shown >= 30) break
  }
  process.exit(0)
}

// ── 4) 写盘：three.json 仅动 title；manifest 按生成器同款模板重生成 ───────────
for (const e of data) e.title = nextTitle.get(e.id)
writeFileSync(JSON_PATH, JSON.stringify(data, null, 2) + '\n')

const q = (s) => "'" + s + "'"
const lines = data
  .map((e) => '  {\n    id: ' + q(e.id) + ',\n    title: ' + q(e.title) + ',\n    category: ' + q(e.category) + ',\n    tags: [' + e.tags.map(q).join(', ') + '],'
    + (e.globals ? '\n    globals: ' + JSON.stringify(e.globals) + ',' : '') + '\n  },')
  .join('\n')
writeFileSync(
  MANIFEST_PATH,
  '// 由 scripts/gen-three-registry.mjs 自动生成（迁移自 curio 示例库），请勿手改。\n'
  + '// 与 src/data/charts/three.json 的对齐由 three-data.test.ts 锁定。\n'
  + '// 注：2026-10-06 起标题由 scripts/fix-three-titles.mjs 维护（curio registry 源已删，gen 不可跑）。\n'
  + "import type { ChartExampleLocalMeta } from './manifest'\n\n"
  + 'export const threeLocalManifest: ChartExampleLocalMeta[] = [\n' + lines + '\n]\n'
  + 'export const threeLocalIds: Set<string> = new Set(threeLocalManifest.map((m) => m.id))\n'
)
console.log(`✓ 已写盘：three.json（${renamed} 条标题）+ three-manifest.ts`)
