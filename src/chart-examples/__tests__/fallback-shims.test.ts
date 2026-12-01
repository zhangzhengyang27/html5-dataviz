import { describe, expect, it, beforeEach } from 'vitest'
import {
  ECHARTS_DATA_ROOT,
  SimplexNoise,
  installEchartsFallbackShims,
} from '../echarts/fallback-shims'

describe('ECharts fallback 全局垫片', () => {
  beforeEach(() => {
    // 每个用例清理掉本文件设置的全局，验证安装函数幂等且可重复执行
    const w = window as unknown as Record<string, unknown>
    delete w.ROOT_PATH
    delete w.SimplexNoise
    delete w.app
    delete w.context
  })

  it('安装官方示例依赖的 ROOT_PATH / SimplexNoise / app / context', () => {
    installEchartsFallbackShims()
    type ShimWindow = Window & {
      ROOT_PATH?: string
      SimplexNoise?: unknown
      app?: { config?: unknown }
      context?: { marker?: boolean }
    }
    const w = window as ShimWindow
    expect(w.ROOT_PATH).toBe(ECHARTS_DATA_ROOT)
    expect(typeof w.SimplexNoise).toBe('function')
    expect(w.app?.config).toEqual({})
    expect('context' in w).toBe(true)
    // fallback 里常见裸赋值 `context = canvas.getContext(...)`，必须可写
    expect(() => {
      w.context = { marker: true }
    }).not.toThrow()
    expect(w.context?.marker).toBe(true)
  })

  it('重复安装不覆盖已有全局值（多个 EChartDemo 同时挂载）', () => {
    installEchartsFallbackShims()
    type ShimWindow = Window & { ROOT_PATH?: string; SimplexNoise?: unknown }
    const w = window as ShimWindow
    const firstNoise = w.SimplexNoise
    w.ROOT_PATH = '/custom-root'
    installEchartsFallbackShims()
    expect(w.ROOT_PATH).toBe('/custom-root')
    expect(w.SimplexNoise).toBe(firstNoise)
  })

  it('SimplexNoise 连续、可复现且落在 [-1, 1]', () => {
    const noise = new SimplexNoise(() => 0.42)
    const a = noise.noise2D(1.25, 2.75)
    const b = noise.noise2D(1.25, 2.75)
    const c = noise.noise3D(0.1, 0.2, 0.3)
    expect(a).toBe(b)
    expect(a).toBeGreaterThanOrEqual(-1)
    expect(a).toBeLessThanOrEqual(1)
    expect(c).toBeGreaterThanOrEqual(-1)
    expect(c).toBeLessThanOrEqual(1)
    // 邻近点不应跳变成完全无关的常量
    expect(Math.abs(noise.noise2D(1.26, 2.75) - a)).toBeLessThan(0.5)
  })
})
