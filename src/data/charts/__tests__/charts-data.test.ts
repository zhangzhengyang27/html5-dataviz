import { describe, expect, it } from 'vitest'
import antv from '../antv.json'
import echarts from '../echarts.json'
import three from '../three.json'
import webgl from '../webgl.json'
import cesium from '../cesium.json'
import { echartsLocalManifest, antvLocalManifest, threeLocalManifest, webglLocalManifest, cesiumLocalManifest } from '@/chart-examples/manifest'

const FILES = [
  { library: 'antv', data: antv, expected: 240 },
  { library: 'echarts', data: echarts, expected: 257 },
  { library: 'three', data: three, expected: 625 },
  { library: 'webgl', data: webgl, expected: 150 },
  { library: 'cesium', data: cesium, expected: 60 },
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

describe('静态图表数据', () => {
  it('每个库的记录数与源库一致', () => {
    for (const { data, expected } of FILES) expect(data).toHaveLength(expected)
  })

  it('总数为 1332（echarts 257 + antv 240 + three 625 + webgl 150 + cesium 60）', () => {
    expect(FILES.reduce((sum, f) => sum + f.data.length, 0)).toBe(1332)
  })

  it('每条记录包含全部元数据 key', () => {
    for (const { data } of FILES) {
      for (const record of data as Record<string, unknown>[]) {
        for (const key of REQUIRED_KEYS) expect(record, `缺 ${key}`).toHaveProperty(key)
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

  // 防回归：生成器抓取官方 demo 标题时曾把未求值的模板表达式写进元数据
  //（如 title: "${{"），直接显示在列表/详情/面包屑。代码字段里的模板串是合法内容，不在此列。
  it('元数据 title/description 不得含未求值的模板表达式', () => {
    const META_KEYS = ['title', 'titleEn', 'description', 'category'] as const
    for (const { library, data } of FILES) {
      for (const record of data as Record<string, unknown>[] & { id: string }[]) {
        for (const key of META_KEYS) {
          const value = record[key]
          if (typeof value === 'string') {
            expect(value, `${library} ${record.id}.${key}`).not.toMatch(/\$\{/)
          }
        }
      }
    }
    for (const meta of [...echartsLocalManifest, ...antvLocalManifest, ...threeLocalManifest, ...webglLocalManifest, ...cesiumLocalManifest]) {
      expect(meta.title, `manifest ${meta.id}`).not.toMatch(/\$\{/)
    }
  })
})
