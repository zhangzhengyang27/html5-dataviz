/**
 * trust JSON 校验：字段完整、id 真实存在、日期合法、许可非空、状态可解释。
 * 在 CI/本地构建前运行，避免手改 JSON 后把不存在的示例标成“已验证”。
 */
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { bigscreenList } from '../src/config/bigscreenData'

interface RecordShape {
  library: string
  id: string
  title: string
  verifiedAt: string
  verifiedBy: string
  runtimeStatus: string
  libVersion: string
  license: string
  bundleSizeKb?: number | null
  a11y?: { keyboard: boolean; contrast: string; colorBlindSafe: boolean }
  notes?: string
}

const root = resolve(import.meta.dirname, '..')
const dir = resolve(root, 'src/data/trust')
const chartIds = new Map<string, Set<string>>()
for (const library of ['echarts', 'antv', 'three', 'webgl', 'cesium']) {
  const data = JSON.parse(
    readFileSync(resolve(root, `src/data/charts/${library}.json`), 'utf8')
  ) as Array<{ id: string }>
  chartIds.set(library, new Set(data.map((item) => item.id)))
}
const screenIds = new Set(bigscreenList.map((item) => item.id))

const errors: string[] = []
const keys = new Set<string>()
let total = 0
for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
  const library = file.replace(/\.json$/, '')
  const records = JSON.parse(readFileSync(resolve(dir, file), 'utf8')) as RecordShape[]
  total += records.length
  for (const [index, record] of records.entries()) {
    const where = `${file}[${index}] ${record.id ?? '?'}`
    if (record.library !== library) errors.push(`${where}: library 与文件名不一致`)
    if (!record.title?.trim()) errors.push(`${where}: title 为空`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(record.verifiedAt) || Number.isNaN(Date.parse(record.verifiedAt))) {
      errors.push(`${where}: verifiedAt 非法`)
    }
    if (!['automated', 'manual'].includes(record.verifiedBy)) errors.push(`${where}: verifiedBy 非法`)
    if (!['ok', 'degraded', 'broken'].includes(record.runtimeStatus)) {
      errors.push(`${where}: runtimeStatus 非法`)
    }
    if (!record.libVersion?.trim()) errors.push(`${where}: libVersion 为空`)
    if (!record.license?.trim()) errors.push(`${where}: license 为空`)
    if (
      record.bundleSizeKb !== null &&
      record.bundleSizeKb !== undefined &&
      (!Number.isFinite(record.bundleSizeKb) || record.bundleSizeKb < 0)
    ) {
      errors.push(`${where}: bundleSizeKb 非法`)
    }
    if (record.runtimeStatus === 'broken' && !record.notes?.trim()) {
      errors.push(`${where}: broken 必须写 notes 说明原因`)
    }
    if (record.a11y && !['AA', 'AAA', 'unchecked'].includes(record.a11y.contrast)) {
      errors.push(`${where}: a11y.contrast 非法`)
    }
    const key = `${library}:${record.id}`
    if (keys.has(key)) errors.push(`${where}: 重复记录`)
    keys.add(key)
    const exists =
      library === 'bigscreen' ? screenIds.has(record.id) : chartIds.get(library)?.has(record.id)
    if (!exists) errors.push(`${where}: 示例 id 不存在`)
  }
}

if (total < 100) errors.push(`trust 记录只有 ${total} 条，Top 100 尚未覆盖`)
if (errors.length) {
  console.error(`validate-trust: ${errors.length} 个问题`)
  for (const error of errors.slice(0, 40)) console.error(`  - ${error}`)
  process.exit(1)
}
console.log(`validate-trust: ${total} 条记录，字段与 id 均有效`)
