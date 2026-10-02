export interface Topic {
  id: string
  name: string
  slug: string
  icon: string
  description: string
  color: string // 主题色，如 '#c0c1ff'
  order: number // 排序权重
  count: number // 该主题下的示例总数
}

export interface CodeExample {
  id: string
  title: string
  description: string
  category: string
  categorySlug: string
  topicSlug: string // ← 新增字段
  tags: string[]
  language: 'html' | 'css' | 'js' | 'mixed'
  html: string
  css?: string
  js?: string
  sourceFile: string
  sourceLine?: number
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  /** 是否为交互式演示（类似 MDN 的 CSS Demo） */
  isInteractive?: boolean
  /** 交互式演示的代码片段列表（仅 isInteractive=true 时使用） */
  snippets?: DemoSnippet[]
  /**
   * 来源分组 slug（ExamplesHub 侧边栏的二级分类）
   * - 将原始混乱的 categorySlug（50d-*, ch01-*, mdn-* 等）归并为标准分组
   * - 同一 sourceGroup 下可继续按 categorySlug 细分
   */
  sourceGroup?: string
  /** 创建时间 */
  createdAt?: string
  /** 更新时间 */
  updatedAt?: string
}

export interface Category {
  name: string
  slug: string
  icon: string
  topicSlug: string // ← 新增字段
  count: number
  description: string
}

export type ViewMode = 'desktop' | 'tablet' | 'mobile'
export type CodeTab = 'html' | 'css' | 'js'

/** 交互式演示中的单个代码片段 */
export interface DemoSnippet {
  label: string
  css: string
}

export type ExamplesViewMode = 'grid' | 'list'
export type ExamplesSortBy =
  'newest' | 'popular' | 'difficulty-asc' | 'difficulty-desc' | 'name-asc'

export interface ExamplesFilterState {
  search: string
  topicSlug: string
  /** 二级分组（sourceGroup），用于侧边栏「主题 → 分组」下钻筛选 */
  sourceGroup: string
  tags: string[]
  sortBy: ExamplesSortBy
  viewMode: ExamplesViewMode
}
