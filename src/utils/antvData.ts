import type { ParsedTable, TableCell, TableColumn } from '@/utils/parseTabular'
import type { AntVPlotLike } from '@/chart-examples/antv/plotRegistry'

type Row = Record<string, unknown>

function isRecord(value: unknown): value is Row {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function uniqueKeys(rows: Row[]): string[] {
  const keys: string[] = []
  for (const row of rows.slice(0, 50)) {
    for (const key of Object.keys(row)) {
      if (!keys.includes(key)) keys.push(key)
    }
  }
  return keys
}

function cell(value: unknown): TableCell {
  if (value === null || value === undefined) return ''
  if (typeof value === 'number' || typeof value === 'string') return value
  return String(value)
}

function inferType(rows: Row[], key: string): TableColumn['type'] {
  const sample = rows.find((row) => row[key] !== null && row[key] !== undefined)
  return sample && typeof sample[key] === 'number' ? 'number' : 'string'
}

/** 把 G2Plot 当前 data 摊平成可编辑表格；多数据源（DualAxes）先取第一组做预览。 */
export function tableFromAntVData(data: unknown): ParsedTable | null {
  let source = data
  if (Array.isArray(source) && Array.isArray(source[0])) source = source[0]
  if (!Array.isArray(source)) return null
  const rows = source.filter(isRecord)
  if (!rows.length) return null
  const keys = uniqueKeys(rows)
  if (!keys.length) return null
  const columns: TableColumn[] = keys.map((key) => ({
    key,
    label: key,
    type: inferType(rows, key),
  }))
  return {
    columns,
    rows: rows.map((row) =>
      Object.fromEntries(keys.map((key) => [key, cell(row[key])]))
    ),
  }
}

function asStringArray(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value
  return value ? [value] : []
}

function columnByKey(table: ParsedTable, key: string | undefined) {
  if (!key) return undefined
  return table.columns.find((column) => column.key === key)
}

function firstNumeric(table: ParsedTable) {
  return table.columns.find((column) => column.type === 'number')
}

function firstString(table: ParsedTable) {
  return table.columns.find((column) => column.type === 'string')
}

function coerce(column: TableColumn, value: TableCell): string | number {
  if (typeof value === 'number') return value
  if (column.type === 'number') {
    const number = Number(value)
    return Number.isFinite(number) ? number : String(value)
  }
  return String(value ?? '')
}

/**
 * 按模板行的字段名映射用户表格：
 * 先认表头同名，再按 x/y/series 的角色 fallback 到字符串列/数值列。
 * 这样用户既能保留 `time,value,type` 原表头，也能直接贴两列新数据。
 */
function mapSeries(
  template: unknown,
  table: ParsedTable,
  plot: AntVPlotLike,
  seriesIndex: number
): Row[] {
  if (!Array.isArray(template)) throw new Error('当前 AntV 示例的数据不是数组，暂不支持替换')
  const rows = template.filter(isRecord)
  if (!rows.length) throw new Error('当前 AntV 示例没有可对齐的数据结构')

  const xFields = asStringArray(plot.options?.xField)
  const yFields = asStringArray(plot.options?.yField)
  const xKey = xFields[0]
  const yKey = yFields[seriesIndex] ?? yFields[0]
  const seriesKey = plot.options?.seriesField
  const colorKey = plot.options?.colorField
  const angleKey = plot.options?.angleField

  const xColumn =
    columnByKey(table, xKey) ??
    columnByKey(table, colorKey) ??
    firstString(table) ??
    table.columns[0]
  const yColumn =
    columnByKey(table, yKey) ??
    columnByKey(table, angleKey) ??
    firstNumeric(table) ??
    table.columns[1] ??
    table.columns[0]
  const seriesColumn = columnByKey(table, seriesKey)
  if (!xColumn || !yColumn) throw new Error('没有识别到可用的 x/y 列')
  if (yColumn.type !== 'number' && !table.rows.every((row) => Number.isFinite(Number(row[yColumn.key])))) {
    throw new Error(`列「${yColumn.label}」不是数值列，无法作为 y 轴`)
  }

  const templateKeys = uniqueKeys(rows)
  return table.rows.map((row) => {
    const next: Row = { ...rows[0] }
    for (const key of templateKeys) {
      const exact = columnByKey(table, key)
      if (exact) {
        next[key] = coerce(exact, row[exact.key])
      } else if (key === xKey || key === colorKey) {
        next[key] = coerce(xColumn, row[xColumn.key])
      } else if (key === yKey || key === angleKey) {
        next[key] = coerce(yColumn, row[yColumn.key])
      } else if (key === seriesKey && seriesColumn) {
        next[key] = coerce(seriesColumn, row[seriesColumn.key])
      }
    }
    return next
  })
}

export interface AntVSwapResult {
  data: unknown
  summary: string
}

/** 生成 changeData 入参；DualAxes 这类 data: [系列A, 系列B] 会逐组映射。 */
export function buildAntVData(
  plot: AntVPlotLike,
  table: ParsedTable
): AntVSwapResult {
  const current = plot.options?.data
  if (Array.isArray(current) && Array.isArray(current[0])) {
    const groups = current.map((series, index) => mapSeries(series, table, plot, index))
    return {
      data: groups,
      summary: `${table.rows.length} 行 × ${groups.length} 组数据源`,
    }
  }
  return {
    data: mapSeries(current, table, plot, 0),
    summary: `${table.rows.length} 行`,
  }
}

export function applyAntVData(plot: AntVPlotLike, table: ParsedTable): string {
  if (typeof plot.changeData !== 'function') {
    throw new Error('当前 AntV 示例未暴露 changeData，暂不支持换数据')
  }
  const result = buildAntVData(plot, table)
  plot.changeData(result.data)
  return result.summary
}
