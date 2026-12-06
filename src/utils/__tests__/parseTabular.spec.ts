import { describe, expect, it } from 'vitest'
import { parseTabular, TableParseError, toCsv } from '../parseTabular'

describe('parseTabular / CSV', () => {
  it('解析中文表头、空行与 CRLF', () => {
    const table = parseTabular('\uFEFF月份,销售额,备注\r\n一月,120,首月\r\n\r\n二月,200,"含,逗号"\r\n')
    expect(table.columns.map((column) => column.label)).toEqual(['月份', '销售额', '备注'])
    expect(table.columns.map((column) => column.type)).toEqual(['string', 'number', 'string'])
    expect(table.rows).toHaveLength(2)
    expect(table.rows[1]['备注']).toBe('含,逗号')
    expect(table.rows[0]['销售额']).toBe('120')
  })

  it('支持引号内换行与双引号转义', () => {
    const table = parseTabular('name,note\nA,"line1\nline2"\nB,"say ""hi"""')
    expect(table.rows).toHaveLength(2)
    expect(table.rows[0].note).toBe('line1\nline2')
    expect(table.rows[1].note).toBe('say "hi"')
  })

  it('列数多于表头时给出行号', () => {
    try {
      parseTabular('a,b\n1,2,3')
      throw new Error('应当抛错')
    } catch (e) {
      expect(e).toBeInstanceOf(TableParseError)
      expect((e as TableParseError).line).toBe(2)
      expect((e as Error).message).toContain('多于表头')
    }
  })

  it('未闭合引号可定位', () => {
    expect(() => parseTabular('a,b\n"unclosed,2')).toThrow(/未闭合的引号/)
  })

  it('超过行数上限时拒绝', () => {
    const lines = ['a,b', ...Array.from({ length: 3 }, (_, index) => `${index},${index}`)]
    expect(() => parseTabular(lines.join('\n'), { maxRows: 2 })).toThrow(/行上限/)
  })
})

describe('parseTabular / JSON', () => {
  it('对象数组按列并集解析', () => {
    const table = parseTabular('[{"月份":"一月","值":1},{"月份":"二月","值":2,"同比":0.2}]')
    expect(table.columns.map((column) => column.key)).toEqual(['月份', '值', '同比'])
    expect(table.rows[1]).toEqual({ 月份: '二月', 值: 2, 同比: 0.2 })
  })

  it('列名 -> 数组 的对象格式', () => {
    const table = parseTabular('{"月份":["一月","二月"],"值":[1,2]}')
    expect(table.columns.map((column) => column.type)).toEqual(['string', 'number'])
    expect(table.rows).toEqual([
      { 月份: '一月', 值: 1 },
      { 月份: '二月', 值: 2 },
    ])
  })

  it('二维数组把首行当表头', () => {
    const table = parseTabular('[["类目","数值"],["A",1],["B",2]]')
    expect(table.columns.map((column) => column.label)).toEqual(['类目', '数值'])
    expect(table.rows).toHaveLength(2)
  })

  it('JSON 语法错误带原因', () => {
    expect(() => parseTabular('[{bad json}]')).toThrow(/JSON 解析失败/)
  })
})

describe('toCsv', () => {
  it('对逗号、引号、换行做转义并可回读', () => {
    const table = parseTabular('name,note\nA,"x,y"\nB,"say ""hi"""')
    const csv = toCsv(table)
    const roundTrip = parseTabular(csv)
    expect(roundTrip.rows).toEqual(table.rows)
  })
})
