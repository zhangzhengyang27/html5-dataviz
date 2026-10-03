import { describe, expect, it } from 'vitest'
import { readdirSync } from 'node:fs'
import antv from '../antv.json'
import apexcharts from '../apexcharts.json'
import chartjs from '../chartjs.json'
import d3 from '../d3.json'
import echarts from '../echarts.json'

const FILES = [
  { library: 'antv', data: antv, expected: 351 },
  { library: 'echarts', data: echarts, expected: 348 },
  { library: 'apexcharts', data: apexcharts, expected: 183 },
  { library: 'd3', data: d3, expected: 119 },
  { library: 'chartjs', data: chartjs, expected: 80 },
]

const REQUIRED_KEYS = [
  'id',
  'library',
  'title',
  'titleEn',
  'description',
  'category',
  'loaderKind',
  'tags',
  'difficulty',
  'sourceUrl',
  'sortOrder',
  'status',
  'requiresGl',
  'requiresMap',
  'thumbnail',
  'createdAt',
  'updatedAt',
]

// 代码字段在编辑能力移除后按需存在：有本地 SFC 的条目已瘦身（SFC ?raw 即源码），
// 无本地 SFC 的兜底条目必须保留至少一个代码字段供渲染/展示
const CODE_KEYS = ['componentCode', 'optionCode', 'initCode']

// 有本地 SFC 的库（与 src/chart-examples/ 目录一致）
const LOCAL_LIBS = new Set(['echarts', 'antv'])

/** 扫描本地 SFC id 集合（与 scripts/slim-chart-json.mjs 的判定保持一致） */
function localSfcIds(lib: string): Set<string> {
  const ids = new Set<string>()
  const rec = (d: string): void => {
    for (const f of readdirSync(d, { withFileTypes: true })) {
      const p = `${d}/${f.name}`
      if (f.isDirectory()) rec(p)
      else if (f.name.endsWith('.vue')) ids.add(f.name.replace(/\.vue$/, ''))
    }
  }
  try {
    rec(`src/chart-examples/${lib}`)
  } catch {
    // 无本地 SFC 目录的库（apexcharts/chartjs/d3）
  }
  return ids
}

const SFC_IDS: Record<string, Set<string>> = Object.fromEntries(
  FILES.map(({ library }) => [library, LOCAL_LIBS.has(library) ? localSfcIds(library) : new Set<string>()])
)

describe('静态图表数据', () => {
  it('每个库的记录数与源库一致', () => {
    for (const { data, expected } of FILES) expect(data).toHaveLength(expected)
  })

  it('总数为 1081', () => {
    expect(FILES.reduce((sum, f) => sum + f.data.length, 0)).toBe(1081)
  })

  it('每条记录包含全部元数据 key', () => {
    for (const { data } of FILES) {
      for (const record of data as Record<string, unknown>[]) {
        for (const key of REQUIRED_KEYS) expect(record, `缺 ${key}`).toHaveProperty(key)
      }
    }
  })

  it('代码字段守恒：有本地 SFC 的条目已瘦身，无 SFC 的条目必须保留代码', () => {
    for (const { library, data } of FILES) {
      const ids = SFC_IDS[library]!
      for (const record of data as Record<string, unknown>[] & { id: string }[]) {
        const hasCode = CODE_KEYS.some((k) => k in record)
        if (ids.has(record.id)) {
          expect(hasCode, `已覆盖条目 ${record.id} 不应再携带代码字段`).toBe(false)
        } else {
          expect(hasCode, `兜底条目 ${record.id} 缺少代码字段`).toBe(true)
        }
      }
    }
  })

  it('library 字段与文件归属一致且 id 唯一', () => {
    const ids = new Set<string>()
    for (const { library, data } of FILES) {
      for (const record of data as { id: string; library: string }[]) {
        expect(record.library).toBe(library)
        expect(ids.has(record.id)).toBe(false)
        ids.add(record.id)
      }
    }
  })
})
