/**
 * 把用户表格映射成 ECharts option 补丁。
 *
 * 只在“能确定语义”的三种结构上工作：
 *  - 直角坐标系：一个文本列做类目，多个数值列做系列；
 *  - 饼/环/漏斗/仪表：文本列做 name，第一个数值列做 value；
 *  - 散点：前两个数值列做 x/y。
 *
 * 地图、关系图、桑基图、雷达图的数据结构差异太大，宁可不支持，
 * 也不要猜错维度后给用户一张“看起来成功但语义错误”的图。
 */

import type { ParsedTable, TableColumn } from './parseTabular'

export type EchartsSwapMode = 'cartesian' | 'pie' | 'scatter'

export interface EchartsSwapResult {
  patch: Record<string, unknown>
  mode: EchartsSwapMode
  categoryColumn: TableColumn
  valueColumns: TableColumn[]
  summary: string
}

type AnyRecord = Record<string, unknown>

const PIE_TYPES = new Set(['pie', 'funnel', 'gauge'])
const CARTESIAN_TYPES = new Set(['line', 'bar', 'area', 'candlestick', 'boxplot', 'pictorialBar'])
const SCATTER_TYPES = new Set(['scatter', 'effectScatter'])

function asArray(value: unknown): AnyRecord[] {
  if (Array.isArray(value)) return value.filter((item): item is AnyRecord => !!item && typeof item === 'object')
  return value && typeof value === 'object' ? [value as AnyRecord] : []
}

function getSeries(option: AnyRecord): AnyRecord[] {
  return asArray(option.series)
}

function firstCategoryColumn(table: ParsedTable): TableColumn {
  return table.columns.find((column) => column.type === 'string') ?? table.columns[0]
}

function numericColumns(table: ParsedTable): TableColumn[] {
  return table.columns.filter((column) => column.type === 'number')
}

function replaceAxis(option: AnyRecord, key: 'xAxis' | 'yAxis', categories: string[]): unknown {
  const axis = option[key]
  if (Array.isArray(axis)) {
    if (!axis.length) return [{ type: 'category', data: categories }]
    return axis.map((item, index) =>
      index === 0 && item && typeof item === 'object'
        ? { ...(item as AnyRecord), data: categories }
        : item
    )
  }
  if (axis && typeof axis === 'object') {
    return { ...(axis as AnyRecord), data: categories }
  }
  return { type: 'category', data: categories }
}

/** 水平条形图的类目在 yAxis；不能永远假设 xAxis.data 才叫类目。 */
function categoryAxis(option: AnyRecord): { key: 'xAxis' | 'yAxis'; data: unknown[] } | null {
  for (const key of ['xAxis', 'yAxis'] as const) {
    const raw = option[key]
    const axis = Array.isArray(raw) ? raw[0] : raw
    const data = axis && typeof axis === 'object' ? (axis as AnyRecord).data : null
    if (Array.isArray(data) && data.length) return { key, data }
  }
  return null
}

/**
 * 构造 option 补丁。调用方用 `setOption(patch, { replaceMerge: ['series'] })`
 * 应用，保证系列数量变化时不会残留上一份数据的旧系列。
 */
export function buildEchartsDataPatch(
  option: AnyRecord,
  table: ParsedTable
): EchartsSwapResult {
  const series = getSeries(option)
  if (!series.length) {
    throw new Error('当前示例没有可替换的 series')
  }
  const firstType = String(series[0]?.type ?? '')
  const supported = PIE_TYPES.has(firstType) || SCATTER_TYPES.has(firstType) || CARTESIAN_TYPES.has(firstType) || firstType === ''
  if (!supported) {
    throw new Error(`暂不支持 ${firstType} 类型的数据替换`)
  }
  const values = numericColumns(table)
  if (!values.length) {
    throw new Error('没有识别到数值列：请确保至少一列全部是数字')
  }
  const category = firstCategoryColumn(table)

  if (PIE_TYPES.has(firstType)) {
    const nameColumn = category
    const valueColumn = values[0]
    const data = table.rows.map((row) => ({
      name: String(row[nameColumn.key] ?? ''),
      value: Number(row[valueColumn.key] ?? 0),
    }))
    return {
      patch: {
        series: series.map((item, index) =>
          index === 0 ? { ...item, data } : item
        ),
      },
      mode: 'pie',
      categoryColumn: nameColumn,
      valueColumns: [valueColumn],
      summary: `按「${nameColumn.label}」拆分，使用「${valueColumn.label}」作为数值`,
    }
  }

  if (SCATTER_TYPES.has(firstType) && values.length >= 2) {
    const xColumn = values[0]
    const yColumn = values[1]
    const data = table.rows.map((row) => [
      Number(row[xColumn.key] ?? 0),
      Number(row[yColumn.key] ?? 0),
    ])
    return {
      patch: {
        series: series.map((item, index) =>
          index === 0 ? { ...item, data } : item
        ),
      },
      mode: 'scatter',
      categoryColumn: xColumn,
      valueColumns: [xColumn, yColumn],
      summary: `使用「${xColumn.label}」与「${yColumn.label}」作为 x/y`,
    }
  }

  const categories = table.rows.map((row) => String(row[category.key] ?? ''))
  const axis = categoryAxis(option)?.key ?? 'xAxis'
  const dataSeries = values.map((column, index) => {
    const template = series[index] ?? series[0] ?? { type: 'line' }
    return {
      ...template,
      name: column.label,
      data: table.rows.map((row) => Number(row[column.key] ?? 0)),
    }
  })

  return {
    patch: {
      [axis]: replaceAxis(option, axis, categories),
      series: dataSeries,
    },
    mode: 'cartesian',
    categoryColumn: category,
    valueColumns: values,
    summary: `按「${category.label}」作为类目，${values.length} 个数值列作为系列`,
  }
}

/**
 * 从当前 option 抽出可直接再导入的示例表格。
 * 只处理直角坐标系/饼图；其他类型返回 null，由 UI 隐藏「载入当前数据」。
 */
export function tableFromEchartsOption(option: AnyRecord): ParsedTable | null {
  const series = getSeries(option)
  if (!series.length) return null
  const firstType = String(series[0]?.type ?? '')

  if (PIE_TYPES.has(firstType)) {
    const data = Array.isArray(series[0].data) ? (series[0].data as unknown[]) : []
    if (!data.length) return null
    const rows = data.map((item) => {
      if (item && typeof item === 'object') {
        const record = item as AnyRecord
        return { 名称: String(record.name ?? ''), 数值: Number(record.value ?? 0) }
      }
      return { 名称: String(item ?? ''), 数值: 0 }
    })
    return {
      columns: [
        { key: '名称', label: '名称', type: 'string' },
        { key: '数值', label: '数值', type: 'number' },
      ],
      rows,
    }
  }

  if (SCATTER_TYPES.has(firstType)) {
    const data = Array.isArray(series[0].data) ? (series[0].data as unknown[]) : []
    const rows = data
      .map((item) => {
        if (Array.isArray(item) && item.length >= 2) {
          return { x: Number(item[0]), y: Number(item[1]) }
        }
        if (item && typeof item === 'object') {
          const record = item as AnyRecord
          const pair = Array.isArray(record.value) ? record.value : null
          if (pair && pair.length >= 2) return { x: Number(pair[0]), y: Number(pair[1]) }
          if (typeof record.x === 'number' && typeof record.y === 'number') {
            return { x: record.x, y: record.y }
          }
        }
        return null
      })
      .filter((row): row is { x: number; y: number } => !!row)
    if (!rows.length) return null
    return {
      columns: [
        { key: 'x', label: 'x', type: 'number' },
        { key: 'y', label: 'y', type: 'number' },
      ],
      rows,
    }
  }

  if (!CARTESIAN_TYPES.has(firstType)) return null

  const axisInfo = categoryAxis(option)
  if (!axisInfo) return null
  const categories = axisInfo.data

  const seen = new Set<string>(['类目'])
  const columns: TableColumn[] = [
    { key: '类目', label: '类目', type: 'string' },
    ...series.map((item, index) => {
      const label = String(item.name ?? `系列 ${index + 1}`)
      let key = label
      let suffix = 2
      while (seen.has(key)) key = `${label} (${suffix++})`
      seen.add(key)
      return { key, label, type: 'number' as const }
    }),
  ]
  const rows = categories.map((category, rowIndex) => {
    const row: Record<string, string | number | null> = {
      类目: String(category ?? ''),
    }
    series.forEach((item, index) => {
      const data = Array.isArray(item.data) ? (item.data as unknown[]) : []
      const value = data[rowIndex]
      row[columns[index + 1].key] =
        typeof value === 'number' ? value : typeof value === 'string' ? value : null
    })
    return row
  })
  return { columns, rows }
}
