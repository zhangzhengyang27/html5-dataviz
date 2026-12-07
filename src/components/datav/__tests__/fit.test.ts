import { describe, expect, it, vi } from 'vitest'
import {
  BIGSCREEN_FIT_STORAGE_KEY,
  parseBigScreenFitMode,
  persistFitMode,
  readStoredFitMode,
  toBigScreenFitQuery,
} from '../fit'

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

describe('fit 本地偏好', () => {
  it('读到的值来自 localStorage，坏值回退 contain', () => {
    localStorage.setItem(BIGSCREEN_FIT_STORAGE_KEY, 'cover')
    expect(readStoredFitMode()).toBe('cover')
    localStorage.setItem(BIGSCREEN_FIT_STORAGE_KEY, 'not-a-mode')
    expect(readStoredFitMode()).toBe('contain')
    localStorage.removeItem(BIGSCREEN_FIT_STORAGE_KEY)
    expect(readStoredFitMode()).toBe('contain')
  })

  it('persistFitMode 写入后可读回；localStorage 抛错时静默', () => {
    persistFitMode('width')
    expect(readStoredFitMode()).toBe('width')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(() => persistFitMode('height')).not.toThrow()
    vi.restoreAllMocks()
    localStorage.removeItem(BIGSCREEN_FIT_STORAGE_KEY)
  })
})
