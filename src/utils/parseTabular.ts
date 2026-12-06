/**
 * 表格文本解析：把用户粘贴的 CSV / JSON 转成统一的列 + 行结构。
 *
 * 只做“数据进入图表”所需的最小推断：
 *  - CSV 支持 RFC4180 引号、逗号、换行、BOM 与空行；
 *  - JSON 支持对象数组、二维数组、{ columns, rows } 以及“列名 -> 数组”；
 *  - 数值列按整列推断，避免把 "2024" 年份误当数值系列。
 *
 * 解析失败必须给出可定位原因（行号/列号），因为用户是在详情页里
 * 直接粘贴，不能只显示一句“格式错误”。
 */

export type TableCell = string | number | null

export interface TableColumn {
  key: string
  label: string
  type: 'number' | 'string'
}

export interface ParsedTable {
  columns: TableColumn[]
  rows: Array<Record<string, TableCell>>
}

export class TableParseError extends Error {
  line?: number
  column?: number

  constructor(message: string, line?: number, column?: number) {
    super(message)
    this.name = 'TableParseError'
    this.line = line
    this.column = column
  }
}

export interface ParseTabularOptions {
  /** 文本上限，默认 2MB；防止把浏览器主线程卡死 */
  maxBytes?: number
  /** 数据行上限，默认 5000 */
  maxRows?: number
  /** 列数上限，默认 80 */
  maxColumns?: number
}

const DEFAULTS: Required<ParseTabularOptions> = {
  maxBytes: 2 * 1024 * 1024,
  maxRows: 5_000,
  maxColumns: 80,
}

function normalizeHeader(value: unknown, index: number): string {
  const text = String(value ?? '').trim()
  return text || `列 ${index + 1}`
}

function makeUniqueHeaders(headers: string[]): string[] {
  const seen = new Map<string, number>()
  return headers.map((header) => {
    const base = header.trim() || '列'
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    return count === 0 ? base : `${base} (${count + 1})`
  })
}

function toCell(value: unknown): TableCell {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'boolean') return value ? 1 : 0
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

/**
 * 数值识别：允许千分位与百分号，但整列都必须是数值才认定为数值列。
 * 只含一个数值、其余为空也算数值列（空单元格在图表里通常表示缺失）。
 */
function parseNumber(value: TableCell): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (value === null) return null
  const text = value.trim()
  if (!text) return null
  const normalized = text.replace(/,/g, '').replace(/%$/, '')
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized)) return null
  const num = Number(normalized)
  return Number.isFinite(num) ? num : null
}

function inferColumns(rawColumns: string[], rows: Array<Record<string, TableCell>>): TableColumn[] {
  return rawColumns.map((label) => {
    let hasNumber = false
    let hasText = false
    for (const row of rows) {
      const value = row[label]
      if (value === null || value === '') continue
      if (parseNumber(value) === null) hasText = true
      else hasNumber = true
      if (hasText) break
    }
    return {
      key: label,
      label,
      // 整列都是数字才当数值列；混合列（如“120 万”）保留文本，避免静默丢精度
      type: hasNumber && !hasText ? 'number' : 'string',
    } satisfies TableColumn
  })
}

function checkLimits(rows: Array<Record<string, TableCell>>, columns: string[], opts: Required<ParseTabularOptions>) {
  if (rows.length > opts.maxRows) {
    throw new TableParseError(`数据行数为 ${rows.length}，超过 ${opts.maxRows} 行上限`)
  }
  if (columns.length > opts.maxColumns) {
    throw new TableParseError(`列数为 ${columns.length}，超过 ${opts.maxColumns} 列上限`)
  }
}

function parseCsv(text: string, opts: Required<ParseTabularOptions>): ParsedTable {
  const records: Array<{ cells: string[]; line: number }> = []
  let cells: string[] = []
  let field = ''
  let inQuotes = false
  let line = 1
  let recordLine = 1
  let column = 1

  const pushField = () => {
    cells.push(field)
    field = ''
    column += 1
  }
  const pushRecord = () => {
    pushField()
    const nonEmpty = cells.some((cell) => cell.trim() !== '')
    if (nonEmpty) records.push({ cells, line: recordLine })
    cells = []
    column = 1
    recordLine = line
  }

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        field += char
        if (char === '\n') line += 1
      }
      continue
    }

    if (char === '"') {
      if (field.trim() !== '') {
        throw new TableParseError('引号必须出现在字段开头', line, column)
      }
      // 允许引号前有空格：保留已输入的空格没有意义，直接丢弃
      field = ''
      inQuotes = true
      continue
    }
    if (char === ',') {
      pushField()
      continue
    }
    if (char === '\r' || char === '\n') {
      if (char === '\r' && text[i + 1] === '\n') i += 1
      pushRecord()
      line += 1
      recordLine = line
      continue
    }
    field += char
    column += 1
  }

  if (inQuotes) {
    throw new TableParseError('存在未闭合的引号', recordLine, column)
  }
  pushRecord()

  if (!records.length) throw new TableParseError('没有可解析的数据行')

  const headerRecord = records[0]
  const headers = makeUniqueHeaders(headerRecord.cells.map(normalizeHeader))
  const rows = records.slice(1).map((record, index) => {
    if (record.cells.length > headers.length) {
      throw new TableParseError(
        `第 ${record.line} 行有 ${record.cells.length} 列，多于表头的 ${headers.length} 列`,
        record.line
      )
    }
    const row: Record<string, TableCell> = {}
    for (let c = 0; c < headers.length; c += 1) {
      row[headers[c]] = record.cells[c] ?? null
    }
    if (!Object.values(row).some((value) => value !== null && value !== '')) {
      throw new TableParseError(`第 ${record.line} 行为空行`, record.line)
    }
    return { row, index }
  })

  const dataRows = rows.map((item) => item.row)
  checkLimits(dataRows, headers, opts)
  return { columns: inferColumns(headers, dataRows), rows: dataRows }
}

function rowsFromObjectArray(items: unknown[]): ParsedTable {
  if (!items.length) throw new TableParseError('JSON 数组为空')
  const first = items[0]
  if (Array.isArray(first)) {
    const header = first.map((value, index) => normalizeHeader(value, index))
    const headers = makeUniqueHeaders(header)
    const rows = items.slice(1).map((item, index) => {
      if (!Array.isArray(item)) {
        throw new TableParseError(`第 ${index + 2} 项不是数组，无法按表格读取`)
      }
      const row: Record<string, TableCell> = {}
      headers.forEach((key, c) => {
        row[key] = toCell(item[c])
      })
      return row
    })
    return { columns: inferColumns(headers, rows), rows }
  }
  if (!first || typeof first !== 'object') {
    throw new TableParseError('JSON 数组需要是对象数组或二维数组')
  }

  const keys: string[] = []
  for (const item of items) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new TableParseError('对象数组里混入了非对象项')
    }
    for (const key of Object.keys(item)) {
      if (!keys.includes(key)) keys.push(key)
    }
  }
  const headers = makeUniqueHeaders(keys)
  const rows = items.map((item) => {
    const source = item as Record<string, unknown>
    const row: Record<string, TableCell> = {}
    keys.forEach((key, index) => {
      row[headers[index]] = toCell(source[key])
    })
    return row
  })
  return { columns: inferColumns(headers, rows), rows }
}

function parseJson(text: string, opts: Required<ParseTabularOptions>): ParsedTable {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch (e) {
    const message = e instanceof Error ? e.message : 'JSON 语法错误'
    throw new TableParseError(`JSON 解析失败：${message}`)
  }

  let table: ParsedTable
  if (Array.isArray(value)) {
    table = rowsFromObjectArray(value)
  } else if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (Array.isArray(record.columns) && Array.isArray(record.rows)) {
      const headers = makeUniqueHeaders(
        record.columns.map((column, index) => normalizeHeader(column, index))
      )
      const rows = record.rows.map((row, index) => {
        if (!Array.isArray(row)) {
          throw new TableParseError(`rows[${index}] 不是数组`)
        }
        const item: Record<string, TableCell> = {}
        headers.forEach((key, c) => {
          item[key] = toCell(row[c])
        })
        return item
      })
      table = { columns: inferColumns(headers, rows), rows }
    } else {
      const keys = Object.keys(record)
      if (!keys.length) throw new TableParseError('JSON 对象为空')
      const lengths = keys.map((key) => (Array.isArray(record[key]) ? (record[key] as unknown[]).length : -1))
      if (lengths.some((length) => length < 0)) {
        throw new TableParseError('JSON 对象需要是“列名 -> 数组”的格式')
      }
      const rowCount = Math.max(...lengths)
      if (rowCount === 0) throw new TableParseError('JSON 列数组为空')
      const headers = makeUniqueHeaders(keys)
      const rows = Array.from({ length: rowCount }, (_, rowIndex) => {
        const row: Record<string, TableCell> = {}
        keys.forEach((key, index) => {
          const column = record[key] as unknown[]
          row[headers[index]] = toCell(column[rowIndex])
        })
        return row
      })
      table = { columns: inferColumns(headers, rows), rows }
    }
  } else {
    throw new TableParseError('JSON 顶层需要是数组或对象')
  }

  checkLimits(table.rows, table.columns.map((column) => column.key), opts)
  return table
}

export function parseTabular(
  input: string,
  options: ParseTabularOptions = {}
): ParsedTable {
  const opts = { ...DEFAULTS, ...options }
  const text = input.replace(/^\uFEFF/, '').trim()
  if (!text) throw new TableParseError('请先粘贴 CSV 或 JSON 数据')

  const bytes = new TextEncoder().encode(text).length
  if (bytes > opts.maxBytes) {
    throw new TableParseError(
      `数据为 ${(bytes / 1024 / 1024).toFixed(2)} MB，超过 ${(opts.maxBytes / 1024 / 1024).toFixed(1)} MB 上限`
    )
  }

  return text.startsWith('{') || text.startsWith('[')
    ? parseJson(text, opts)
    : parseCsv(text, opts)
}

/** 把二维表转回 CSV，用于「载入当前示例数据」与测试夹具。 */
export function toCsv(table: ParsedTable): string {
  const escape = (value: TableCell): string => {
    const text = value === null ? '' : String(value)
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const header = table.columns.map((column) => escape(column.label)).join(',')
  const lines = table.rows.map((row) =>
    table.columns.map((column) => escape(row[column.key] ?? null)).join(',')
  )
  return [header, ...lines].join('\n')
}
