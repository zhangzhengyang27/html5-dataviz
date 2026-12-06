import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { COLLECTIONS } from '../collections'
import { bigscreenList } from '@/config/bigscreenData'

const LIBRARIES = ['echarts', 'antv', 'three', 'webgl', 'cesium'] as const

function loadLibrary(library: string): Array<{ id: string; title: string }> {
  const file = resolve(process.cwd(), 'src/data/charts', `${library}.json`)
  return JSON.parse(readFileSync(file, 'utf8')) as Array<{ id: string; title: string }>
}

const chartIds = new Map<string, Set<string>>(
  LIBRARIES.map((library) => [library, new Set(loadLibrary(library).map((item) => item.id))])
)
const screenIds = new Set(bigscreenList.map((item) => item.id))

describe('任务型集合数据', () => {
  it('包含 6 个集合、40+ 个条目', () => {
    expect(COLLECTIONS).toHaveLength(6)
    const total = COLLECTIONS.reduce((sum, collection) => sum + collection.items.length, 0)
    expect(total).toBeGreaterThanOrEqual(40)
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

  it('封面文件存在', () => {
    for (const collection of COLLECTIONS) {
      expect(collection.cover.startsWith('/')).toBe(true)
      const file = resolve(process.cwd(), 'public', collection.cover.replace(/^\//, ''))
      expect(existsSync(file), `封面不存在 ${collection.cover}`).toBe(true)
    }
  })
})
