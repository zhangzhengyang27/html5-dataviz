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
  /** three 库专用：列表分区；缺省视为 example（主库） */
  section?: 'example' | 'webgpu' | 'course' | 'xr'
  /** three 库专用：资产根路径注入（ASSET_HOST/FILE_HOST/HOST），挂载时透传给示例组件 */
  globals?: Record<string, string>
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
  /** 非 three 库的分区：按分类集合过滤（由 UI 的 group 展开） */
  categories?: string[]
  search?: string
  /** three 库专用：example（缺省）/ course / xr */
  section?: 'example' | 'webgpu' | 'course' | 'xr'
  /** 只看已通过自动冒烟的示例（trust 索引中 runtimeStatus=ok） */
  verifiedOnly?: boolean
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
