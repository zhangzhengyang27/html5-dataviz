import { describe, expect, it, vi } from 'vitest'
import { applyAntVData, buildAntVData, tableFromAntVData } from '@/utils/antvData'
import type { ParsedTable } from '@/utils/parseTabular'

const table: ParsedTable = {
  columns: [
    { key: 'month', label: 'month', type: 'string' },
    { key: 'value', label: 'value', type: 'number' },
  ],
  rows: [
    { month: '一月', value: 10 },
    { month: '二月', value: 20 },
  ],
}

describe('antvData', () => {
  it('把对象数组摊平成可编辑表格', () => {
    const result = tableFromAntVData([
      { time: '一月', value: 10 },
      { time: '二月', value: 20 },
    ])
    expect(result?.columns.map((column) => column.key)).toEqual(['time', 'value'])
    expect(result?.rows[1]).toEqual({ time: '二月', value: 20 })
  })

  it('DualAxes 这类嵌套 data 取第一组做预览', () => {
    const result = tableFromAntVData([
      [{ time: '一月', value: 10 }],
      [{ time: '一月', count: 3 }],
    ])
    expect(result?.columns.map((column) => column.key)).toEqual(['time', 'value'])
  })

  it('按字段名映射，保留原有 series 字段', () => {
    const plot = {
      options: {
        data: [{ time: 'x', value: 1, type: 'uv' }],
        xField: 'time',
        yField: 'value',
        seriesField: 'type',
      },
    }
    const result = buildAntVData(plot, table)
    expect(result.data).toEqual([
      { time: '一月', value: 10, type: 'uv' },
      { time: '二月', value: 20, type: 'uv' },
    ])
  })

  it('表头不匹配时按字符串列/数值列回退', () => {
    const plot = {
      options: { data: [{ time: 'x', value: 1 }], xField: 'time', yField: 'value' },
    }
    const custom: ParsedTable = {
      columns: [
        { key: '月份', label: '月份', type: 'string' },
        { key: '数值', label: '数值', type: 'number' },
      ],
      rows: [{ 月份: '三月', 数值: 30 }],
    }
    expect(buildAntVData(plot, custom).data).toEqual([{ time: '三月', value: 30 }])
  })

  it('DualAxes 逐组映射并调用 changeData', () => {
    const changeData = vi.fn()
    const plot = {
      options: {
        data: [
          [{ time: 'x', value: 1 }],
          [{ time: 'x', count: 2 }],
        ],
        xField: 'time',
        yField: ['value', 'count'],
      },
      changeData,
    }
    const summary = applyAntVData(plot, table)
    expect(summary).toBe('2 行 × 2 组数据源')
    expect(changeData).toHaveBeenCalledTimes(1)
    expect(changeData.mock.calls[0][0]).toEqual([
      [
        { time: '一月', value: 10 },
        { time: '二月', value: 20 },
      ],
      [
        { time: '一月', count: 10 },
        { time: '二月', count: 20 },
      ],
    ])
  })
})
