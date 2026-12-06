/**
 * AntV 运行时实例登记表。
 *
 * G2Plot 把实例藏在示例 SFC 的局部变量里，父组件拿不到；这里用一张
 * “容器 → 实例”的 Map 做桥，供工具条换数据。表本身不 import G2Plot，
 * 避免把 1MB 图表库打进所有详情页的首屏 chunk。
 */
export interface AntVPlotLike {
  options?: {
    data?: unknown
    xField?: string | string[]
    yField?: string | string[]
    seriesField?: string
    colorField?: string
    angleField?: string
  }
  changeData?: (data: unknown) => void
  container?: Element
}

const plots = new Map<Element, AntVPlotLike>()

export function registerAntVPlot(plot: AntVPlotLike, container: Element): void {
  plots.set(container, plot)
}

export function unregisterAntVPlot(container: Element): void {
  plots.delete(container)
}

/** 在详情页 stage 内找最近登记的 AntV 实例；换页后旧容器会被 cleanup。 */
export function findAntVPlot(root: Element | null): AntVPlotLike | null {
  if (!root) return null
  let hit: AntVPlotLike | null = null
  let hitDepth = -1
  for (const [container, plot] of plots) {
    if (!root.contains(container)) continue
    // 同一个 stage 里可能有多个图（Mix/DualAxes），优先取 DOM 层级更深的那个
    let depth = 0
    let node: Element | null = container
    while (node && node !== root) {
      depth += 1
      node = node.parentElement
    }
    if (depth > hitDepth) {
      hit = plot
      hitDepth = depth
    }
  }
  return hit
}

/** 示例 chunk / G2Plot 初始化可能晚于工具条：等实例登记后再读数据或换数据。 */
export async function waitForAntVPlot(
  root: Element | null,
  timeoutMs = 2500
): Promise<AntVPlotLike | null> {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const hit = findAntVPlot(root)
    if (hit) return hit
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  return findAntVPlot(root)
}

export function clearAntVPlots(): void {
  plots.clear()
}
