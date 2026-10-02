import { describe, expect, it } from 'vitest'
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
  'optionCode',
  'loaderKind',
  'tags',
  'difficulty',
  'sourceUrl',
  'sortOrder',
  'status',
  'requiresGl',
  'requiresMap',
  'initCode',
  'componentCode',
  'thumbnail',
  'createdAt',
  'updatedAt',
]

describe('静态图表数据', () => {
  it('每个库的记录数与源库一致', () => {
    for (const { data, expected } of FILES) expect(data).toHaveLength(expected)
  })

  it('总数为 1081', () => {
    expect(FILES.reduce((sum, f) => sum + f.data.length, 0)).toBe(1081)
  })

  it('每条记录 key 集合完整（camelCase 映射无遗漏）', () => {
    for (const { data } of FILES) {
      for (const record of data as Record<string, unknown>[]) {
        expect(Object.keys(record).sort()).toEqual([...REQUIRED_KEYS].sort())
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
