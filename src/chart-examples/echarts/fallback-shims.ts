/**
 * ECharts GL / fallback 全局垫片。
 *
 * 背景：`src/chart-examples/echarts/fallback` 下的 54 个 SFC 是从官方示例
 * 原样迁移的脚本，它们默认运行在“浏览器全局变量”环境里，直接引用
 * `ROOT_PATH`、`SimplexNoise`、`app` 等全局。本项目把它们放进 `<script setup>`
 * （ESM 严格模式）后，这些未声明标识符会直接抛 ReferenceError，表现为
 * “渲染失败”或空白 canvas。
 *
 * 这里只补官方示例真正依赖的全局，且保持幂等：多个 EChartDemo 同时挂载时
 * 不会互相覆盖；不引入 d3（由具体示例按需 loadScript，避免每个 2D 图都吃 d3）。
 */

/** 官方示例使用 `ROOT_PATH + '/data-gl/asset/...'`，本项目资源根是 /echarts-data */
export const ECHARTS_DATA_ROOT = '/echarts-data'

type NoiseRandom = () => number

/**
 * 官方示例只用到 noise2D/noise3D。这里实现值噪声（value noise）而不是完整
 * Simplex：官方示例的用途是生成地形/柱状体的连续起伏，视觉上连续即可；
 * 完整 Simplex 需要置换表与 4D 梯度，收益不大，反而增加包体。
 */
export class SimplexNoise {
  private readonly seed: number

  constructor(random: NoiseRandom = Math.random) {
    // 官方示例传 Math.random 作为种子；固定下来后同一实例的噪声场可复现
    const source = typeof random === 'function' ? random : Math.random
    this.seed = Math.floor(source() * 0xffffffff)
  }

  /** 使用坐标哈希 + 平滑插值，保证同一坐标永远得到同一值（[-1, 1]） */
  private hash(x: number, y: number, z: number, w = 0): number {
    let n =
      Math.imul(x, 374761393) ^
      Math.imul(y, 668265263) ^
      Math.imul(z, 2147483647) ^
      Math.imul(w, 1274126177) ^
      this.seed
    n = Math.imul(n ^ (n >>> 13), 1274126177)
    n ^= n >>> 16
    // 转成 [0,1) 后再映射到 [-1,1]
    return ((n >>> 0) / 4294967296) * 2 - 1
  }

  private fade(t: number): number {
    // Perlin 的 6t^5 - 15t^4 + 10t^3
    return t * t * t * (t * (t * 6 - 15) + 10)
  }

  private lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t
  }

  noise2D(x: number, y: number): number {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const xf = x - xi
    const yf = y - yi
    const u = this.fade(xf)
    const v = this.fade(yf)
    const n00 = this.hash(xi, yi, 0)
    const n10 = this.hash(xi + 1, yi, 0)
    const n01 = this.hash(xi, yi + 1, 0)
    const n11 = this.hash(xi + 1, yi + 1, 0)
    return this.lerp(this.lerp(n00, n10, u), this.lerp(n01, n11, u), v)
  }

  noise3D(x: number, y: number, z: number): number {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const zi = Math.floor(z)
    const xf = x - xi
    const yf = y - yi
    const zf = z - zi
    const u = this.fade(xf)
    const v = this.fade(yf)
    const w = this.fade(zf)
    const x00 = this.lerp(this.hash(xi, yi, zi), this.hash(xi + 1, yi, zi), u)
    const x10 = this.lerp(this.hash(xi, yi + 1, zi), this.hash(xi + 1, yi + 1, zi), u)
    const x01 = this.lerp(this.hash(xi, yi, zi + 1), this.hash(xi + 1, yi, zi + 1), u)
    const x11 = this.lerp(this.hash(xi, yi + 1, zi + 1), this.hash(xi + 1, yi + 1, zi + 1), u)
    return this.lerp(this.lerp(x00, x10, v), this.lerp(x01, x11, v), w)
  }

  noise4D(x: number, y: number, z: number, w: number): number {
    // 示例未使用 4D；保留 API 避免第三方代码探测时报 undefined
    return this.noise3D(x + w * 0.37, y + w * 0.73, z + w * 0.11)
  }
}

/** `app.config` / `app.configParameters` 是 ECharts 官方“可配置示例”的全局约定 */
function createAppShim(): Record<string, unknown> {
  return {
    config: {},
    configParameters: {},
  }
}

interface GlobalShimWindow extends Window {
  ROOT_PATH?: string
  SimplexNoise?: typeof SimplexNoise
  app?: Record<string, unknown>
  context?: unknown
}

/**
 * 安装垫片。必须在 fallback SFC 的 setup/onReady 执行前调用。
 * `context` 用 defineProperty 确保属性存在且可写：示例里常见
 * `context = canvas.getContext('2d')` 的裸赋值，在严格模式下只有全局属性
 * 已存在时才不会抛 ReferenceError。
 */
export function installEchartsFallbackShims(): void {
  if (typeof window === 'undefined') return
  const w = window as GlobalShimWindow
  if (!w.ROOT_PATH) w.ROOT_PATH = ECHARTS_DATA_ROOT
  if (!w.SimplexNoise) w.SimplexNoise = SimplexNoise
  if (!w.app) w.app = createAppShim()
  if (!('context' in w)) {
    Object.defineProperty(w, 'context', {
      configurable: true,
      writable: true,
      value: null,
    })
  }
}
