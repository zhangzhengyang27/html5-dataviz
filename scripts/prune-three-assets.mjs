#!/usr/bin/env node
/**
 * 删除 Three.js 独占资产（只删清单里明确列出的文件）。
 *
 * 安全边界：
 * - 只接受 public/{threejs-official,external-examples,three-project,granary-3d} 下的路径；
 * - 每个文件必须先被 git 跟踪，删除后可用 git checkout 恢复；
 * - 默认 dry-run，只有 --apply 才 unlink；
 * - 不删目录，避免误伤同目录其他示例的共享资产。
 *
 * 用法：
 *   node scripts/prune-three-assets.mjs --list docs/three-asset-prune-2026-12-02.csv
 *   node scripts/prune-three-assets.mjs --list docs/three-asset-prune-2026-12-02.csv --apply
 */
import { readFile, unlink } from 'node:fs/promises'
import { existsSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

const args = process.argv.slice(2)
const listArg = args.indexOf('--list')
const listPath = listArg > -1 ? args[listArg + 1] : null
const apply = args.includes('--apply')
if (!listPath) {
  console.error('用法: node scripts/prune-three-assets.mjs --list <csv> [--apply]')
  process.exit(1)
}

const roots = [
  'public/threejs-official/',
  'public/external-examples/',
  'public/three-project/',
  'public/granary-3d/',
]
const raw = await readFile(listPath, 'utf8')
const paths = raw
  .split('\n')
  .slice(1) // 跳过表头
  .map((line) => line.split(',')[0].replace(/^"|"$/g, '').trim())
  .filter(Boolean)

let total = 0
let removed = 0
const skipped = []
for (const p of paths) {
  const abs = resolve(p)
  if (!roots.some((root) => abs.startsWith(resolve(root)))) {
    skipped.push(`${p}（不在允许的 public 资产根下）`)
    continue
  }
  if (!existsSync(abs)) {
    skipped.push(`${p}（不存在）`)
    continue
  }
  try {
    execFileSync('git', ['ls-files', '--error-unmatch', p], { stdio: 'ignore' })
  } catch {
    skipped.push(`${p}（未被 git 跟踪，删除不可恢复）`)
    continue
  }
  const size = statSync(abs).size
  total += size
  if (apply) await unlink(abs)
  removed++
  console.log(`${apply ? '删除' : '将删除'} ${(size / 1024 / 1024).toFixed(2)} MB  ${p}`)
}

console.log(`\n${apply ? '已删除' : '待删除'} ${removed} 个文件，${(total / 1024 / 1024).toFixed(2)} MB`)
if (skipped.length) {
  console.log(`跳过 ${skipped.length} 个：`)
  for (const s of skipped) console.log(`  - ${s}`)
}
if (!apply) console.log('这是 dry-run；确认后加 --apply。')
