import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { COLLECTIONS } from '../collections'
import { bigscreenList } from '@/config/bigscreenData'

const LIBRARIES = ['three', 'webgl', 'cesium'] as const

function loadLibrary(library: string): Array<{ id: string; title: string }> {
  const file = resolve(process.cwd(), 'src/data/charts', `${library}.json`)
  return JSON.parse(readFileSync(file, 'utf8')) as Array<{ id: string; title: string }>
}

const chartIds = new Map<string, Set<string>>(
  LIBRARIES.map((library) => [library, new Set(loadLibrary(library).map((item) => item.id))])
)
const screenIds = new Set(bigscreenList.map((item) => item.id))

describe('任务型集合数据', () => {
  it('包含 5 个集合、35+ 个条目', () => {
    // 关系网络随 echarts/antv 示例下架删除：三个 3D 库里没有严格匹配的关系图示例
    expect(COLLECTIONS.map((collection) => collection.id)).toEqual([
      'monitoring',
      'reporting',
      'geo',
      'three-d',
      'learning',
    ])
    const total = COLLECTIONS.reduce((sum, collection) => sum + collection.items.length, 0)
    expect(total).toBeGreaterThanOrEqual(35)
  })

  it('每个集合 6–8 个条目，且理由不为空', () => {
    for (const collection of COLLECTIONS) {
      expect(collection.items.length).toBeGreaterThanOrEqual(6)
      expect(collection.items.length).toBeLessThanOrEqual(8)
      for (const item of collection.items) {
        expect(item.reason.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('单个集合内条目不重复，且能解析到真实示例', () => {
    for (const collection of COLLECTIONS) {
      const seen = new Set<string>()
      for (const item of collection.items) {
        const key = `${item.type}:${item.library}:${item.id}`
        expect(seen.has(key), `重复条目 ${key}`).toBe(false)
        seen.add(key)

        if (item.type === 'bigscreen') {
          expect(screenIds.has(item.id), `大屏不存在 ${item.id}`).toBe(true)
        } else {
          expect(LIBRARIES).toContain(item.library as (typeof LIBRARIES)[number])
          expect(chartIds.get(item.library)?.has(item.id), `图表不存在 ${item.library}/${item.id}`).toBe(
            true
          )
        }
      }
    }
  })

  it('图表条目能经详情页同一条解析链找到本地组件', async () => {
    // 详情页不读 JSON，而是经 useLocalExample 查本地 manifest 与 SFC 文件；
    // 两边不一致时集合卡片能显示、点进去却是「未找到示例」
    const { resolveLocalExample } = await import('@/composables/useLocalExample')
    for (const collection of COLLECTIONS) {
      for (const item of collection.items) {
        if (item.type !== 'chart') continue
        const found = await resolveLocalExample(item.library, item.id)
        expect(found, `详情页无法解析 ${item.library}/${item.id}`).not.toBeNull()
        expect(found?.source.length, `源码为空 ${item.library}/${item.id}`).toBeGreaterThan(0)
      }
    }
  })

  it('封面文件存在', () => {
    for (const collection of COLLECTIONS) {
      expect(collection.cover.startsWith('/')).toBe(true)
      const file = resolve(process.cwd(), 'public', collection.cover.replace(/^\//, ''))
      expect(existsSync(file), `封面不存在 ${collection.cover}`).toBe(true)
    }
  })
})
