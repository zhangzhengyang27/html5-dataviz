import type {
  CategoryStat,
  ChartExample,
  FindChartExamplesQuery,
  PaginatedChartExampleListResult,
} from '@/types/chart-examples'
import antvData from '@/data/charts/antv.json'
import apexData from '@/data/charts/apexcharts.json'
import chartjsData from '@/data/charts/chartjs.json'
import d3Data from '@/data/charts/d3.json'
import echartsData from '@/data/charts/echarts.json'

const DATASETS: Record<string, ChartExample[]> = {
  antv: antvData as unknown as ChartExample[],
  apexcharts: apexData as unknown as ChartExample[],
  chartjs: chartjsData as unknown as ChartExample[],
  d3: d3Data as unknown as ChartExample[],
  echarts: echartsData as unknown as ChartExample[],
}

const DEFAULT_PAGE_SIZE = 20

function filterLibrary(library: string): ChartExample[] {
  return DATASETS[library] ?? []
}

export async function getChartExamples(
  query: FindChartExamplesQuery
): Promise<PaginatedChartExampleListResult> {
  const keyword = query.search?.trim().toLowerCase() ?? ''
  const filtered = filterLibrary(query.library).filter((item) => {
    if (query.category && item.category !== query.category) return false
    if (keyword) {
      const haystack =
        `${item.title} ${item.titleEn ?? ''} ${item.description ?? ''} ${(item.tags ?? []).join(' ')}`.toLowerCase()
      if (!haystack.includes(keyword)) return false
    }
    return true
  })
  const page = query.page ?? 1
  const limit = query.limit ?? DEFAULT_PAGE_SIZE
  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const start = (page - 1) * limit
  return {
    data: filtered.slice(start, start + limit),
    pagination: { total, page, limit, totalPages },
  }
}

export async function getChartExample(id: string): Promise<ChartExample> {
  for (const list of Object.values(DATASETS)) {
    const hit = list.find((item) => item.id === id)
    if (hit) return hit
  }
  throw new Error(`图表示例不存在: ${id}`)
}

export async function getChartCategories(library: string): Promise<{ data: CategoryStat[] }> {
  const counter = new Map<string, number>()
  for (const item of filterLibrary(library)) {
    counter.set(item.category, (counter.get(item.category) ?? 0) + 1)
  }
  return {
    data: [...counter.entries()]
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
  }
}
