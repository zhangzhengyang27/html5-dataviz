/**
 * 用原型补丁登记 G2Plot 实例，避免改 240 个示例 SFC。
 *
 * 只在 AntV 详情页动态加载：installer 本身 import 整个 @antv/g2plot，
 * 若静态引到工具条会把图表库塞进所有详情页首屏。
 */
import * as G2Plot from '@antv/g2plot'
import {
  registerAntVPlot,
  unregisterAntVPlot,
  type AntVPlotLike,
} from './plotRegistry'

type PlotCtor = {
  prototype?: {
    render?: (...args: unknown[]) => unknown
    destroy?: (...args: unknown[]) => unknown
  }
}

let installed = false

export function installAntVPlotRegistry(): void {
  if (installed) return
  installed = true

  for (const value of Object.values(G2Plot)) {
    if (typeof value !== 'function') continue
    const proto = (value as PlotCtor).prototype
    if (!proto?.render) continue

    const originalRender = proto.render as ((...args: unknown[]) => unknown) & {
      __antvRegistryWrapped?: boolean
    }
    if (originalRender.__antvRegistryWrapped) continue

    const wrappedRender = function (this: AntVPlotLike, ...args: unknown[]) {
      const result = originalRender.apply(this, args)
      if (this.container instanceof Element) registerAntVPlot(this, this.container)
      return result
    } as ((...args: unknown[]) => unknown) & { __antvRegistryWrapped?: boolean }
    wrappedRender.__antvRegistryWrapped = true
    proto.render = wrappedRender

    const originalDestroy = proto.destroy
    if (typeof originalDestroy === 'function') {
      proto.destroy = function (this: AntVPlotLike, ...args: unknown[]) {
        if (this.container instanceof Element) unregisterAntVPlot(this.container)
        return originalDestroy.apply(this, args)
      }
    }
  }
}
