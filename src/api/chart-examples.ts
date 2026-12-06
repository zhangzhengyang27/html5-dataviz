import type {
  CategoryStat,
  ChartExample,
  FindChartExamplesQuery,
  PaginatedChartExampleListResult,
} from '@/types/chart-examples'
import { isVerified } from '@/data/trust'

/**
 * 各库数据集按需加载：JSON 不再静态 import（曾把 ~20MB 打进 base chunk）。
 * 首次访问某库时才拉取对应 chunk，并缓存 Promise。
 * 库白名单为 echarts / antv / three / webgl / cesium；apexcharts、chartjs、d3 已于 2026-10 删除（渲染器从未实现，数据残缺）。
 * three（2026-10-04 迁入）/ cesium（2026-10-14 迁入）：全量本地 SFC，数据仅作列表元信息，渲染走详情页本地方案 B。
 */
const DATASET_LOADERS: Record<string, () => Promise<ChartExample[]>> = {
  antv: () => import('@/data/charts/antv.json').then((m) => m.default as unknown as ChartExample[]),
  echarts: () =>
    import('@/data/charts/echarts.json').then((m) => m.default as unknown as ChartExample[]),
  three: () => import('@/data/charts/three.json').then((m) => m.default as unknown as ChartExample[]),
  webgl: () => import('@/data/charts/webgl.json').then((m) => m.default as unknown as ChartExample[]),
  cesium: () =>
    import('@/data/charts/cesium.json').then((m) => m.default as unknown as ChartExample[]),
}

const datasetCache = new Map<string, Promise<ChartExample[]>>()

function loadLibrary(library: string): Promise<ChartExample[]> {
  const cached = datasetCache.get(library)
  if (cached) return cached
  const loader = DATASET_LOADERS[library]
  // 与原 filterLibrary 语义一致：未知库返回空集
  if (!loader) return Promise.resolve([])
  // 失败时清出缓存，允许下次重试
  const pending = loader().catch((error: unknown) => {
    datasetCache.delete(library)
    throw error
  })
  datasetCache.set(library, pending)
  return pending
}

const DEFAULT_PAGE_SIZE = 20

export async function getChartExamples(
  query: FindChartExamplesQuery
): Promise<PaginatedChartExampleListResult> {
  const library = await loadLibrary(query.library)
  const keyword = query.search?.trim().toLowerCase() ?? ''
  const filtered = library.filter((item) => {
    // three 库的课程 / XR 与主库分开展示；缺省 section 视为 example，
    // 保证 echarts/antv/webgl/cesium 等没有该字段的库行为不变。
    if (query.section && (item.section ?? 'example') !== query.section) return false
    if (query.category && item.category !== query.category) return false
    // 非 three 库的分区是“分类集合”而不是条目字段：UI 只把 group 写进 URL，
    // 请求时展开成 categories 传给 API，避免为每个库再造一套 section 字段。
    if (query.categories?.length && !query.categories.includes(item.category)) return false
    // 可信筛选在分页前执行，total 与页数才是全库口径；只筛当前页会误导用户。
    if (query.verifiedOnly && !isVerified(query.library, item.id)) return false
    if (keyword) {
      const haystack =
        `${item.title} ${item.titleEn ?? ''} ${item.description ?? ''} ${(item.tags ?? []).join(' ')}`.toLowerCase()
      if (!haystack.includes(keyword)) return false
    }
    return true
  })
  // 与原后端语义一致：page 最小为 1，limit 上限 200
  const page = Math.max(1, query.page ?? 1)
  const limit = Math.min(200, Math.max(1, query.limit ?? DEFAULT_PAGE_SIZE))
  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const start = (page - 1) * limit
  return {
    data: filtered.slice(start, start + limit),
    pagination: { total, page, limit, totalPages },
  }
}

/**
 * 按 id 查单条。传入 library 时只加载该库数据集（详情页已知库，避免全库扫描）；
 * 省略时与原实现一致，按 antv → echarts 顺序扫描。
 */
/** 与网络/解析错误区分：详情页据此显示“未找到”而不是“加载失败” */
export class ChartExampleNotFoundError extends Error {
  constructor(id: string) {
    super(`图表示例不存在: ${id}`)
    this.name = 'ChartExampleNotFoundError'
  }
}

export async function getChartExample(id: string, library?: string): Promise<ChartExample> {
  const libraries = library ? [library] : Object.keys(DATASET_LOADERS)
  for (const lib of libraries) {
    const hit = (await loadLibrary(lib)).find((item) => item.id === id)
    if (hit) return hit
  }
  throw new ChartExampleNotFoundError(id)
}

export async function getChartCategories(
  library: string,
  section?: 'example' | 'webgpu' | 'course' | 'xr'
): Promise<{ data: CategoryStat[] }> {
  const counter = new Map<string, number>()
  for (const item of await loadLibrary(library)) {
    if (section && (item.section ?? 'example') !== section) continue
    counter.set(item.category, (counter.get(item.category) ?? 0) + 1)
  }
  return {
    data: [...counter.entries()]
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
  }
}

/**
 * 全局搜索专用：一次加载 5 个库的完整元数据，用于跨库排序。
 *
 * 只在打开 ⌘K 搜索面板时调用；列表页仍按库懒加载，避免把 1,332 条明细
 * 塞进首页。5 个 JSON 合计 gzip 约 74KB，属于可接受的面板级开销。
 */
export async function getAllChartExamples(): Promise<ChartExample[]> {
  const sets = await Promise.all(
    Object.keys(DATASET_LOADERS).map((library) => loadLibrary(library))
  )
  return sets.flat()
}
