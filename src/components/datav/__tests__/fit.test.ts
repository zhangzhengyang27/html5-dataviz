import { describe, expect, it } from 'vitest'
import { parseBigScreenFitMode, toBigScreenFitQuery } from '../fit'

describe('大屏适配模式 URL 契约', () => {
  it('接受合法的字符串和 query 数组', () => {
    expect(parseBigScreenFitMode('cover')).toBe('cover')
    expect(parseBigScreenFitMode(['width', 'cover'])).toBe('width')
  })

  it('非法值一律回退 null，不能把坏链接当成有效模式', () => {
    expect(parseBigScreenFitMode(undefined)).toBeNull()
    expect(parseBigScreenFitMode('')).toBeNull()
    expect(parseBigScreenFitMode('stretch')).toBeNull()
  })

  it('默认 contain 不写 query，非默认值才可分享', () => {
    expect(toBigScreenFitQuery('contain')).toBeUndefined()
    expect(toBigScreenFitQuery('cover')).toBe('cover')
  })
})
