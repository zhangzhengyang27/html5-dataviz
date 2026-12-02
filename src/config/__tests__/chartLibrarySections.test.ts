import { describe, expect, it } from 'vitest'
import { CHART_LIBRARY_SECTIONS, fitCategoryToGroup } from '../chartLibrarySections'
import echarts from '@/data/charts/echarts.json'
import antv from '@/data/charts/antv.json'
import webgl from '@/data/charts/webgl.json'
import cesium from '@/data/charts/cesium.json'

const FILES = [
  { library: 'echarts', data: echarts },
  { library: 'antv', data: antv },
  { library: 'webgl', data: webgl },
  { library: 'cesium', data: cesium },
]

describe('图表库分区配置', () => {
  it('每个库的分区恰好覆盖全部分类，且不重复', () => {
    for (const { library, data } of FILES) {
      const sections = CHART_LIBRARY_SECTIONS[library]
      expect(sections, `${library} 缺少分区`).toBeTruthy()

      const actual = [...new Set(data.map((row) => row.category))].sort()
      const configured = sections.flatMap((section) => section.categories).sort()
      expect(configured, `${library} 分区分类与数据不一致`).toEqual(actual)
      expect(new Set(configured).size, `${library} 分区分类重复`).toBe(configured.length)
    }
  })

  it('分区 id 在库内唯一且可用于 URL', () => {
    for (const [library, sections] of Object.entries(CHART_LIBRARY_SECTIONS)) {
      const ids = sections.map((section) => section.id)
      expect(new Set(ids).size, `${library} 分区 id 重复`).toBe(ids.length)
      for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/)
    }
  })

  it('分类不属于当前分区时清空，避免 group 与 cat 交集为空', () => {
    const geo3d = CHART_LIBRARY_SECTIONS.echarts.find((section) => section.id === 'geo3d')!
    expect(fitCategoryToGroup('地图', geo3d.categories)).toBe('地图')
    expect(fitCategoryToGroup('饼图', geo3d.categories)).toBe('')
    expect(fitCategoryToGroup('', geo3d.categories)).toBe('')
    // “全部”没有分类集合，任何分类都应保留
    expect(fitCategoryToGroup('饼图', undefined)).toBe('饼图')
  })
})
