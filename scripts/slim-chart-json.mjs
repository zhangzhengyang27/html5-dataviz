#!/usr/bin/env node
/**
 * 图表 JSON 瘦身：编辑能力移除后，SFC 是唯一真源。
 * 对已有本地 SFC 的条目删除 componentCode/optionCode/initCode 代码字段
 * （详情页源码弹窗读 SFC 的 ?raw 源码，JSON 代码串纯冗余）；
 * 无本地 SFC 的兜底条目（54 echarts + 17 antv）与死库条目保留代码字段。
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { readdirSync } from 'node:fs'

const CODE_FIELDS = ['componentCode', 'optionCode', 'initCode']
const LIBS = ['antv', 'apexcharts', 'chartjs', 'd3', 'echarts']

function sfcIds(lib) {
  const ids = new Set()
  // apexcharts/chartjs/d3 无本地 SFC 目录（死库/兜底库），返回空集
  const dir = `src/chart-examples/${lib}`
  let exists = true
  try {
    readdirSync(dir)
  } catch {
    exists = false
  }
  if (!exists) return ids
  const rec = (d) => {
    for (const f of readdirSync(d, { withFileTypes: true })) {
      const p = `${d}/${f.name}`
      if (f.isDirectory()) rec(p)
      else if (f.name.endsWith('.vue')) ids.add(f.name.replace(/\.vue$/, ''))
    }
  }
  rec(dir)
  return ids
}

let totalFreed = 0
for (const lib of LIBS) {
  const path = `src/data/charts/${lib}.json`
  const before = readFileSync(path).length
  const entries = JSON.parse(readFileSync(path, 'utf8'))
  const ids = sfcIds(lib)
  let slimmed = 0
  for (const e of entries) {
    if (!ids.has(e.id)) continue
    for (const f of CODE_FIELDS) delete e[f]
    slimmed++
  }
  const json = JSON.stringify(entries)
  writeFileSync(path, json)
  const after = Buffer.byteLength(json)
  totalFreed += before - after
  console.log(
    `${lib}: ${entries.length} 条，瘦身 ${slimmed} 条（有 SFC），${(before / 1048576).toFixed(1)}MB → ${(after / 1048576).toFixed(1)}MB`
  )
}
console.log(`合计释放 ${(totalFreed / 1048576).toFixed(1)}MB`)
