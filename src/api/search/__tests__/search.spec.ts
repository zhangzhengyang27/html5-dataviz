import { describe, expect, it } from 'vitest'
import { loadSearchItems, searchItems } from '../index'
import { parseIntent } from '../intent'
import { normalizeText, splitQueryTerms } from '../normalize'
import type { SearchItem } from '../types'

function makeItem(overrides: Partial<SearchItem>): SearchItem {
  return {
    id: 'sample',
    type: 'chart',
    library: 'webgl',
    title: '示例',
    category: '折线图',
    tags: [],
    requiresGl: false,
    requiresMap: false,
    ...overrides,
  }
}

describe('搜索文本归一化', () => {
  it('统一全半角、大小写与标点', () => {
    expect(normalizeText('  ３D 地图！ ')).toBe('3d 地图')
  })

  it('为中文生成 2/3-gram，英文保持整词', () => {
    const terms = splitQueryTerms('区域销售 ECharts')
    expect(terms).toContain('区域销售')
    expect(terms).toContain('区域')
    expect(terms).toContain('销售')
    expect(terms).toContain('echarts')
    expect(terms).not.toContain('ec')
  })
})

describe('意图解析', () => {
  it('把“区域销售深色大屏”拆成大屏 + 深色 + 区域', () => {
    const intent = parseIntent('适合区域销售对比的深色大屏')
    expect(intent.output).toBe('bigscreen')
    expect(intent.strictOutput).toBe(true)
    expect(intent.tags).toContain('深色')
    expect(intent.requiresMap).toBe(true)
    expect(intent.ruleLabels).toContain('大屏')
    expect(intent.ruleLabels).toContain('深色')
    expect(intent.residual).not.toContain('大屏')
  })

  it('“3D 地图”同时要求地图与 GL，且是严格过滤', () => {
    const intent = parseIntent('3D 地图')
    expect(intent.requiresMap).toBe(true)
    expect(intent.strictMap).toBe(true)
    expect(intent.requiresGl).toBe(true)
    expect(intent.strictGl).toBe(true)
  })

  it('点名已下架的 ECharts / AntV 时不再锁定库', () => {
    for (const query of ['ECharts 堆叠面积图', 'AntV 基础饼图']) {
      const intent = parseIntent(query)
      expect(intent.libraries, query).not.toContain('echarts')
      expect(intent.libraries, query).not.toContain('antv')
      expect(intent.strictLibraries, query).toBe(false)
    }
  })
})

describe('跨库排序', () => {
  const salesScreen = makeItem({
    id: 'sales-screen',
    type: 'bigscreen',
    library: 'bigscreen',
    title: '销售大数据分析',
    category: '企业通用',
    description: '区域销售地图与排行',
    tags: ['企业通用'],
    requiresMap: true,
  })
  const businessScreen = makeItem({
    id: 'business-screen',
    type: 'bigscreen',
    library: 'bigscreen',
    title: '业务数据可视化大屏',
    category: '数据仪表盘',
    description: '外卖业务实时订单趋势',
  })
  const lineChart = makeItem({
    id: 'line-basic',
    type: 'chart',
    library: 'webgl',
    title: '基础折线图',
    category: '折线图',
    tags: ['折线图'],
  })
  const stackChart = makeItem({
    id: 'area-stack',
    type: 'chart',
    library: 'webgl',
    title: '堆叠面积图',
    category: '面积图',
    tags: ['面积图', '堆叠'],
  })
  const items = [salesScreen, businessScreen, lineChart, stackChart]

  it('搜索已下架的库名不抛错：不锁定库，库名本身也不算命中', () => {
    for (const query of ['echarts', 'antv']) {
      const result = searchItems(items, query)
      expect(result.total, query).toBe(0)
      expect(result.intent.libraries, query).toEqual([])
    }
  })

  it('真实索引只含 22 个大屏 + 826 条 3D 示例；搜已下架的库名不抛错，命中都来自现存库且文本里真的含查询词', async () => {
    const real = await loadSearchItems()
    expect(real.filter((item) => item.type === 'bigscreen')).toHaveLength(22)
    expect(real.filter((item) => item.type === 'chart')).toHaveLength(826)

    const residualGrams = ['堆叠', '叠柱', '柱状', '状图', '堆叠柱', '叠柱状', '柱状图']
    const cases: Array<[string, string[]]> = [
      ['echarts', ['echarts']],
      ['antv', ['antv']],
      ['ECharts 堆叠柱状图', ['echarts', ...residualGrams]],
    ]
    for (const [query, words] of cases) {
      const result = searchItems(real, query)
      // 已下架的库不再作为过滤条件
      expect(result.intent.libraries, query).toEqual([])
      for (const hit of result.hits) {
        expect(['bigscreen', 'three', 'webgl', 'cesium'], query).toContain(hit.item.library)
        const text = [
          hit.item.title,
          hit.item.titleEn ?? '',
          hit.item.description ?? '',
          hit.item.category,
          ...hit.item.tags,
          // 引擎按设计也会用 id / library 做子串匹配（如 pieCharts 含 echarts）
          hit.item.id,
          hit.item.library,
        ]
          .join(' ')
          .toLowerCase()
        // 命中必须来自文本里的查询词（或其残余词），不能只是因为库名
        expect(words.some((word) => text.includes(word)), `${query} → ${hit.item.library}/${hit.item.id}`).toBe(
          true
        )
      }
    }
  })

  it('“销售大屏”把大屏排在图表前', () => {
    const result = searchItems(items, '销售大屏')
    expect(result.hits[0]?.item.id).toBe('sales-screen')
    expect(result.groups[0]?.key).toBe('bigscreen')
  })

  it('“折线图”优先返回图表示例', () => {
    const result = searchItems(items, '折线图')
    expect(result.hits[0]?.item.id).toBe('line-basic')
  })

  it('“地图”优先返回带地图信号的条目', () => {
    const result = searchItems(items, '地图')
    expect(result.hits[0]?.item.id).toBe('sales-screen')
  })

  it('“堆叠面积图”命中面积图而不是折线图', () => {
    const result = searchItems(items, '堆叠面积图')
    expect(result.hits[0]?.item.id).toBe('area-stack')
  })

  it('无匹配词返回空集', () => {
    const result = searchItems(items, '完全不存在的术语xyz')
    expect(result.total).toBe(0)
    expect(result.hits).toHaveLength(0)
  })

  it('“大屏”只返回大屏，并带意图解释', () => {
    const result = searchItems(items, '大屏')
    expect(result.hits.length).toBe(2)
    expect(result.hits.every((hit) => hit.item.type === 'bigscreen')).toBe(true)
    expect(result.intent.ruleLabels).toContain('大屏')
  })
})

describe('意图与残余词的门控', () => {
  it('明确类目不会被残余词挤出结果', () => {
    const pie = makeItem({
      id: 'pie-basic',
      title: '基础饼图',
      category: '饼图',
      tags: ['饼图'],
    })
    const legend = makeItem({
      id: 'product-legend',
      title: '产品类别',
      category: 'legend',
    })
    const result = searchItems([legend, pie], '产品销售占比饼图')
    expect(result.hits[0]?.item.id).toBe('pie-basic')
  })

  it('“3D 风力发电机”只保留真正命中“风力”的条目', () => {
    const wind = makeItem({
      id: 'wind',
      title: '3D风力涡轮机模型展示',
      category: '3D可视化',
      tags: ['3D'],
      requiresGl: true,
    })
    const generic = makeItem({
      id: 'generic-3d',
      title: '点',
      category: '基础入门',
      tags: ['3D'],
      requiresGl: true,
    })
    const result = searchItems([wind, generic], '3D 风力发电机')
    expect(result.hits.map((hit) => hit.item.id)).toEqual(['wind'])
  })

  it('查询里点名“旭日图”时优先旭日图而不是矩形树图', () => {
    const sunburst = makeItem({
      id: 'sunburst',
      title: '基础旭日图',
      category: '旭日图',
      tags: ['旭日图'],
    })
    const treemap = makeItem({
      id: 'treemap',
      title: '显示父层级标签',
      category: '矩形树图',
      tags: ['矩形树图'],
    })
    const result = searchItems([treemap, sunburst], '旭日图层级')
    expect(result.hits[0]?.item.id).toBe('sunburst')
  })

  it('“3D 地球模型”：主题（地球）命中优先于只匹配修饰词（模型）的通用结果', () => {
    const globe = makeItem({
      id: 'points-earth',
      library: 'three',
      title: '粒子地球',
      category: '动画与粒子',
      tags: ['粒子/点云'],
      requiresGl: true,
    })
    const loader = makeItem({
      id: 'gltf-loader',
      library: 'three',
      title: 'GLTF 模型加载',
      category: '加载与资源',
      tags: ['GLTF模型加载'],
      requiresGl: true,
    })
    const result = searchItems([loader, globe], '3D 地球模型')
    expect(result.hits[0]?.item.id, '主题命中的地球条目应排在只含“模型”的通用条目前').toBe(
      'points-earth'
    )
    expect(result.intent.consumedTerms).toContain('地球')
  })
})
