import { describe, expect, it } from 'vitest'
import { exportFilename, exportTimestamp } from '../exportChart'

describe('exportChart 文件名', () => {
  it('库名/示例 id 中的非法字符转成连字符', () => {
    const name = exportFilename({ library: 'echarts', id: 'line simple/中文' }, 'png')
    expect(name).toMatch(/^echarts-line-simple-[0-9]{8}-[0-9]{4}\.png$/)
  })

  it('时间戳固定为 YYYYMMDD-HHmm', () => {
    const stamp = exportTimestamp(new Date(2026, 11, 6, 9, 5))
    expect(stamp).toBe('20261206-0905')
  })
})
