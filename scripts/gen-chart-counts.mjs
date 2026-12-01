#!/usr/bin/env node
/**
 * 从 chart-examples/*manifest.ts 生成首页专用的库计数。
 *
 * 首页只需要 5 个数字，却曾静态 import 整个 manifest（约 415KB，含 1912 条标题/标签），
 * 把首屏 JS 推高。计数文件保持几行，manifest 仅在打开全局搜索时动态加载。
 * 重新生成：node scripts/gen-chart-counts.mjs（manifest 更新后执行）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const manifestDir = path.join(root, 'src/chart-examples')
const outPath = path.join(root, 'src/config/chartLibraryCounts.ts')

const counts = {}
for (const file of ['manifest.ts', 'three-manifest.ts', 'webgl-manifest.ts', 'cesium-manifest.ts']) {
  const text = fs.readFileSync(path.join(manifestDir, file), 'utf8')
  const blockRe = /export const (\w+)LocalManifest: ChartExampleLocalMeta\[\] = \[([\s\S]*?)\n\]/g
  for (const match of text.matchAll(blockRe)) {
    // 每条记录固定缩进 4 空格；只数条目顶层 id，避免 tags 等数组里的字符串干扰
    const entries = match[2].match(/^ {4}id:/gm)?.length ?? 0
    counts[match[1].replace(/LocalManifest$/, '')] = entries
  }
}

const lines = [
  '// 由 scripts/gen-chart-counts.mjs 从 chart-examples/*manifest.ts 生成，勿手改。',
  '// 首页只依赖计数，避免为 5 个数字拉取整个 manifest。',
  'export const CHART_LIBRARY_COUNTS: Record<string, number> = {',
  ...Object.entries(counts).map(([id, count]) => `  ${id}: ${count},`),
  '}',
  '',
]
fs.writeFileSync(outPath, lines.join('\n'))
console.log(counts)
