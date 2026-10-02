export interface ChartExample {
  id: string
  library: string
  title: string
  titleEn?: string
  description?: string
  category: string
  optionCode?: string
  loaderKind: string
  tags: string[]
  difficulty?: string
  sourceUrl?: string
  sortOrder: number
  status: string
  requiresGl: boolean
  requiresMap: boolean
  initCode?: string
  componentCode?: string
  thumbnail?: string | null
  createdAt: string
  updatedAt: string
}

export interface CategoryStat {
  category: string
  count: number
}

export interface FindChartExamplesQuery {
  library: string
  page?: number
  limit?: number
  category?: string
  search?: string
}

export interface PaginatedChartExampleListResult {
  data: ChartExample[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}
