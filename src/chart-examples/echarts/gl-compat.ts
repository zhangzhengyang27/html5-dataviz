import * as echarts from 'echarts'

/**
 * echarts-gl 2.1 的 3D 布局回调在 ECharts 6 的 render 管线里会先于数据布局执行。
 * 表现不是显式异常，而是 `getItemLayout()` 为 undefined，随后 Bar3DView 读取
 * `layout[0]` 才抛错——页面只剩一个已 init、无 painter 的空容器。
 *
 * 这里注册一个后置 layout 回调，仅补齐“坐标系统已存在但 layout 缺失”的
 * cartesian3D bar3D 数据；不覆盖已经算好的布局，避免影响正常示例。
 */
type CoordLike = {
  type?: string
  dimensions?: string[]
  size?: number[]
  getAxis?: (name: string) => {
    type?: string
    getBandWidth?: () => number
    scale?: { getExtent: () => number[] }
  }
  dataToPoint?: (value: number[], out?: number[]) => number[]
}
type SeriesLike = {
  coordinateSystem?: CoordLike
  get?: (key: string) => unknown
  coordDimToDataDim?: (name: string) => string[]
  getData?: () => DataLike
}
type DataLike = {
  count: () => number
  hasValue?: (idx: number) => boolean
  get?: (dim: string, idx: number) => number
  getItemModel?: (idx: number) => { option?: unknown; getShallow?: (key: string, keepAll?: boolean) => unknown }
  getItemLayout: (idx: number) => unknown
  setItemLayout: (idx: number, layout: unknown) => void
  setLayout: (key: string, value: unknown) => void
  each: (dims: string[], cb: (x: number, y: number, z: number, idx: number) => void) => void
}

let installed = false

function layoutPoints(series: SeriesLike, key: 'points'): void {
  const coord = series.coordinateSystem
  const data = series.getData?.()
  if (!coord || !coord.dimensions || !data || data.count() === 0) return
  if (data.getItemLayout(0) != null) return
  const dims = (coord.dimensions ?? ['x', 'y', 'z']).slice(0, 3).map((dim) => series.coordDimToDataDim?.(dim)?.[0])
  if (dims.some((dim) => !dim)) return
  const points = new Float32Array(data.count() * 3)
  data.each(dims as string[], (x, y, z, idx) => {
    if (data.hasValue && !data.hasValue(idx)) {
      points[idx * 3] = points[idx * 3 + 1] = points[idx * 3 + 2] = NaN
      return
    }
    const pt = coord.dataToPoint?.([x, y, z]) ?? [x, y, z]
    points[idx * 3] = pt[0]
    points[idx * 3 + 1] = pt[1]
    points[idx * 3 + 2] = pt[2]
  })
  data.setLayout(key, points)
}

function layoutScatterGL(series: SeriesLike): void {
  const coord = series.coordinateSystem
  const data = series.getData?.()
  if (!coord || !data || data.count() === 0) return
  if (data.getItemLayout(0) != null) return
  const dims = (coord.dimensions ?? ['lng', 'lat']).slice(0, 2)
  if (dims.length < 2) return
  const points = new Float32Array(data.count() * 2)
  data.each(dims, (x, y, _z, idx) => {
    const pt = coord.dataToPoint?.([x, y]) ?? [x, y]
    points[idx * 2] = pt[0]
    points[idx * 2 + 1] = pt[1]
  })
  data.setLayout('points', points)
}

function layoutLines3D(series: SeriesLike): void {
  const coord = series.coordinateSystem
  const data = series.getData?.()
  if (!coord || !data || data.count() === 0) return
  if (!['globe', 'geo3D', 'mapbox3D', 'maptalks3D'].includes(coord.type ?? '')) return
  if (data.getItemLayout(0) != null) return
  const isPolyline = series.get?.('polyline') === true
  data.setLayout('lineType', isPolyline ? 'polyline' : 'cubicBezier')
  for (let idx = 0; idx < data.count(); idx++) {
    const item = data.getItemModel?.(idx)
    const coords = item?.option instanceof Array ? item.option : item?.getShallow?.('coords', true)
    if (!Array.isArray(coords) || coords.length < 2) continue
    const pts = (coords as number[][]).map((c) => coord.dataToPoint?.(c) ?? c)
    if (isPolyline) {
      const flat = new Float32Array(pts.length * 3)
      pts.forEach((p, i) => {
        flat[i * 3] = p[0]
        flat[i * 3 + 1] = p[1]
        flat[i * 3 + 2] = p[2]
      })
      data.setItemLayout(idx, flat)
    } else {
      const p0 = pts[0]
      const p3 = pts[pts.length - 1]
      const lerp = (t: number) => [
        p0[0] + (p3[0] - p0[0]) * t,
        p0[1] + (p3[1] - p0[1]) * t,
        p0[2] + (p3[2] - p0[2]) * t,
      ]
      data.setItemLayout(idx, [p0, lerp(0.3), lerp(0.7), p3])
    }
  }
}

function layoutBar3D(series: SeriesLike): void {
  const coord = series.coordinateSystem
  const data = series.getData?.()
  if (!coord || !coord.dimensions || !data || data.count() === 0) return
  if (data.getItemLayout(0) != null) return

  const dims = ['x', 'y', 'z'].map((dim) => series.coordDimToDataDim?.(dim)?.[0])
  if (dims.some((dim) => !dim)) return

  const size = coord.size
  const xAxis = coord.getAxis?.('x')
  const yAxis = coord.getAxis?.('y')
  const zAxis = coord.getAxis?.('z')
  if (!size || !xAxis || !yAxis || !zAxis?.scale) return

  let barSize = series.get?.('barSize') as number | number[] | null | undefined
  if (barSize == null) {
    const width =
      xAxis.type === 'category'
        ? (xAxis.getBandWidth?.() ?? 0) * 0.7
        : (Math.round(size[0] / Math.sqrt(data.count())) * 0.6)
    const depth =
      yAxis.type === 'category'
        ? (yAxis.getBandWidth?.() ?? 0) * 0.7
        : (Math.round(size[1] / Math.sqrt(data.count())) * 0.6)
    barSize = [width, depth]
  } else if (!Array.isArray(barSize)) {
    barSize = [barSize, barSize]
  }

  const zExtent = zAxis.scale.getExtent()
  const zCrossZero = !((zExtent[0] > 0 && zExtent[1] > 0) || (zExtent[0] < 0 && zExtent[1] < 0))

  data.each(dims as string[], (x, y, z, idx) => {
    // stacked bar3D 的基准值需要 stackResultDimension；缺失时退回 0，
    // 至少保证几何可见，具体堆叠高度仍由 echarts-gl 的正式布局负责。
    const startValue = zCrossZero ? 0 : zExtent[0]
    const start = (coord as unknown as { dataToPoint: (p: number[]) => number[] }).dataToPoint([x, y, startValue])
    const end = (coord as unknown as { dataToPoint: (p: number[]) => number[] }).dataToPoint([x, y, z])
    let height = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2])
    if (Math.abs(height) === 0) height = 0.1
    const dir = [0, end[1] < start[1] ? -1 : 1, 0]
    data.setItemLayout(idx, [start, dir, [barSize[0], height, barSize[1]]])
  })
  data.setLayout('orient', [1, 0, 0])
}

export function installEchartsGlCompatLayouts(): void {
  if (installed) return
  const registrar = echarts as unknown as {
    registerLayout?: (cb: (ecModel: { eachSeriesByType: (type: string, cb: (s: SeriesLike) => void) => void }) => void) => void
  }
  if (typeof registrar.registerLayout !== 'function') return
  installed = true
  registrar.registerLayout((ecModel) => {
    ecModel.eachSeriesByType('bar3D', (series) => {
      layoutBar3D(series)
    })
    // scatter3D / surface 在 ECharts 6 下同样会因 GL 布局注册晚于 init 而
    // 丢失 points 布局；这里补一份坐标转换后的 typed array。
    ecModel.eachSeriesByType('scatterGL', (series) => layoutScatterGL(series))
    ecModel.eachSeriesByType('scatter3D', (series) => layoutPoints(series, 'points'))
    ecModel.eachSeriesByType('line3D', (series) => layoutPoints(series, 'points'))
    ecModel.eachSeriesByType('surface', (series) => layoutPoints(series, 'points'))
    ecModel.eachSeriesByType('lines3D', (series) => layoutLines3D(series))
  })
}
