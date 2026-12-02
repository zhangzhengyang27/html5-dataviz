#!/usr/bin/env node
/**
 * 从 data/charts/*.json 生成首页专用的库计数。
 *
 * 首页只需要几个数字（three 额外拆课程/XR），却曾静态 import 整个 manifest（约 415KB，含 1912 条标题/标签），
 * 把首屏 JS 推高。计数文件保持几行，manifest 仅在打开全局搜索时动态加载。
 *
 * 以 JSON 而不是 manifest 为准：echarts/antv 有部分 fallback 条目只存在于 JSON 与组件目录，
 * 不在本地 manifest 中，按 manifest 计数会少算。
 * 重新生成：node scripts/gen-chart-counts.mjs（数据更新后执行）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const manifestDir = path.join(root, 'src/chart-examples')
const outPath = path.join(root, 'src/config/chartLibraryCounts.ts')

const counts = {}
const libs = ['echarts', 'antv', 'three', 'webgl', 'cesium']
for (const name of libs) {
  const rows = JSON.parse(fs.readFileSync(path.join(root, 'src/data/charts', `${name}.json`), 'utf8'))
  if (name === 'three') {
    // three 库把 WebGPU / 课程 / XR 单独分区：首页“示例”只算主库。
    const section = (s) => rows.filter((row) => (row.section ?? 'example') === s).length
    counts.three = section('example')
    counts.threeWebgpu = section('webgpu')
    counts.threeCourse = section('course')
    counts.threeXr = section('xr')
  } else {
    counts[name] = rows.length
  }
}

const lines = [
  '// 由 scripts/gen-chart-counts.mjs 从 chart-examples/*manifest.ts 生成，勿手改。',
  '// 首页只依赖计数，避免为 7 个数字拉取整个 manifest。',
  'export const CHART_LIBRARY_COUNTS: Record<string, number> = {',
  ...Object.entries(counts).map(([id, count]) => `  ${id}: ${count},`),
  '}',
  '',
]
fs.writeFileSync(outPath, lines.join('\n'))
console.log(counts)
