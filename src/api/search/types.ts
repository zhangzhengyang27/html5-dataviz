import type { ChartExample } from '@/types/chart-examples'
import type { BigScreenConfig } from '@/config/bigscreenData'

/** 全局搜索里同时承载图表示例与大屏模板，用 type 区分跳转目标。 */
export type SearchItemType = 'chart' | 'bigscreen'

export interface SearchItem {
  id: string
  type: SearchItemType
  /** 图表库 id；大屏统一为 bigscreen */
  library: string
  title: string
  titleEn?: string
  description?: string
  category: string
  tags: string[]
  difficulty?: string
  requiresGl: boolean
  requiresMap: boolean
  section?: string
  thumbnail?: string | null
}

/**
 * 查询意图：把“区域销售深色大屏”拆成可解释的槽位。
 * strict* 表示该槽位来自明确词（如“大屏”“地图”“ECharts”），
 * 非 strict 的槽位只加分不过滤，避免中文短查询被过度约束。
 */
export interface SearchIntent {
  libraries: string[]
  strictLibraries: boolean
  categories: string[]
  tags: string[]
  output?: SearchItemType
  strictOutput: boolean
  requiresMap?: boolean
  strictMap: boolean
  requiresGl?: boolean
  strictGl: boolean
  difficulty?: string
  /** 命中的规则名，用于 UI 上的“意图”解释 */
  ruleLabels: string[]
  /** 去掉意图词后的残余查询，用于字段打分 */
  residual: string
}

export interface SearchHit {
  item: SearchItem
  score: number
  /** 残余查询词的字段得分；用来区分“真命中”与“只靠意图加分”的宽泛结果 */
  fieldScore: number
  reasons: string[]
}

export interface SearchGroup {
  key: string
  label: string
  hits: SearchHit[]
}

export interface SearchResponse {
  query: string
  intent: SearchIntent
  /** 全部命中，按分数排序；UI 自行截断，避免“30 条截断”导致按库入口丢失计数 */
  hits: SearchHit[]
  groups: SearchGroup[]
  total: number
}

export type SearchChartExample = ChartExample
export type SearchBigScreen = BigScreenConfig
