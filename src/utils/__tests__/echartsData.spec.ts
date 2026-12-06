import { describe, expect, it } from 'vitest'
import { buildEchartsDataPatch, tableFromEchartsOption } from '../echartsData'
import { parseTabular } from '../parseTabular'

const cartesianOption = {
  xAxis: { type: 'category', data: ['Mon', 'Tue'] },
  yAxis: { type: 'value' },
  series: [{ type: 'line', name: '旧系列', data: [1, 2] }],
}

describe('buildEchartsDataPatch', () => {
  it('直角坐标：文本列做类目，数值列做系列', () => {
    const table = parseTabular('月份,销售额,利润\n一月,120,20\n二月,200,50')
    const result = buildEchartsDataPatch(cartesianOption, table)
    expect(result.mode).toBe('cartesian')
    expect(result.patch.xAxis).toEqual({ type: 'category', data: ['一月', '二月'] })
    const series = result.patch.series as Array<Record<string, unknown>>
    expect(series).toHaveLength(2)
    expect(series[0]).toMatchObject({ name: '销售额', data: [120, 200] })
    expect(series[1]).toMatchObject({ name: '利润', data: [20, 50] })
  })

  it('饼图：文本列做 name，第一个数值列做 value', () => {
    const table = parseTabular('渠道,占比\n自然搜索,30\n直接访问,70')
    const result = buildEchartsDataPatch({ series: [{ type: 'pie', data: [] }] }, table)
    expect(result.mode).toBe('pie')
    const series = result.patch.series as Array<Record<string, unknown>>
    expect(series[0].data).toEqual([
      { name: '自然搜索', value: 30 },
      { name: '直接访问', value: 70 },
    ])
  })

  it('散点：前两个数值列做 x/y', () => {
    const table = parseTabular('x,y\n1,2\n3,4')
    const result = buildEchartsDataPatch({ series: [{ type: 'scatter', data: [] }] }, table)
    expect(result.mode).toBe('scatter')
    const series = result.patch.series as Array<Record<string, unknown>>
    expect(series[0].data).toEqual([
      [1, 2],
      [3, 4],
    ])
  })

  it('关系图等复杂结构明确拒绝，而不是猜维度', () => {
    const table = parseTabular('a,b\nx,y')
    expect(() => buildEchartsDataPatch({ series: [{ type: 'graph' }] }, table)).toThrow(
      /暂不支持 graph/
    )
  })

  it('水平条形图：类目在 yAxis 时替换 yAxis', () => {
    const table = parseTabular('类目,数值\n北京,10\n上海,20')
    const result = buildEchartsDataPatch(
      {
        xAxis: { type: 'value' },
        yAxis: { type: 'category', data: ['旧 A', '旧 B'] },
        series: [{ type: 'bar', data: [1, 2] }],
      },
      table
    )
    expect(result.patch.yAxis).toEqual({ type: 'category', data: ['北京', '上海'] })
    expect(result.patch.xAxis).toBeUndefined()
  })

  it('没有数值列时提示原因', () => {
    const table = parseTabular('a,b\nx,y')
    expect(() => buildEchartsDataPatch(cartesianOption, table)).toThrow(/没有识别到数值列/)
  })
})

describe('tableFromEchartsOption', () => {
  it('从直角坐标 option 还原可编辑表格', () => {
    const table = tableFromEchartsOption({
      xAxis: { data: ['Mon', 'Tue'] },
      series: [
        { type: 'line', name: 'A', data: [1, 2] },
        { type: 'bar', name: 'B', data: [3, 4] },
      ],
    })
    expect(table?.columns.map((column) => column.key)).toEqual(['类目', 'A', 'B'])
    expect(table?.rows).toEqual([
      { 类目: 'Mon', A: 1, B: 3 },
      { 类目: 'Tue', A: 2, B: 4 },
    ])
  })

  it('从水平条形图 option 还原类目', () => {
    const table = tableFromEchartsOption({
      xAxis: { type: 'value' },
      yAxis: { type: 'category', data: ['北京', '上海'] },
      series: [{ type: 'bar', data: [1, 2] }],
    })
    expect(table?.rows).toEqual([
      { 类目: '北京', '系列 1': 1 },
      { 类目: '上海', '系列 1': 2 },
    ])
  })

  it('从散点 option 还原 x/y 两列', () => {
    const table = tableFromEchartsOption({
      xAxis: { type: 'value' },
      yAxis: { type: 'value' },
      series: [{ type: 'scatter', data: [[1, 2], [3, 4]] }],
    })
    expect(table?.rows).toEqual([
      { x: 1, y: 2 },
      { x: 3, y: 4 },
    ])
  })

  it('从饼图 option 还原名称/数值', () => {
    const table = tableFromEchartsOption({
      series: [{ type: 'pie', data: [{ name: 'A', value: 1 }, { name: 'B', value: 2 }] }],
    })
    expect(table?.rows).toEqual([
      { 名称: 'A', 数值: 1 },
      { 名称: 'B', 数值: 2 },
    ])
  })
})
