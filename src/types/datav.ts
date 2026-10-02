/**
 * 数据可视化大屏通用类型
 */

export type IconName =
  | 'chart-bar'
  | 'chart-area'
  | 'chart-pie'
  | 'chart-line'
  | 'align-left'
  | 'calendar'
  | 'clock'
  | 'warning'
  | 'check-circle'
  | 'trophy'
  | 'show-chart'

export interface DigitalFlopConfig {
  number: number[]
  toFixed?: number
  textAlign?: 'left' | 'center' | 'right'
  content?: string
  style?: {
    fontSize?: number
    color?: string
  }
}

export interface RankingConfig {
  data: { name: string; value: number }[]
  waitTime?: number
  unit?: string
  rowNum?: number
  carousel?: 'single' | 'page'
}

export interface ScrollTableConfig {
  header?: string[]
  data?: string[][]
  rowNum?: number
  headerBGC?: string
  headerFontSize?: number
  columnFontSize?: number
  columnMarginTop?: number
  columnMarginRight?: number
  oddRowBGC?: string
  evenRowBGC?: string
  waitTime?: number
  headerHeight?: number
  columnWidth?: number[]
  columnIndex?: string[]
  columnStyle?: Record<string, string>[]
  align?: ('left' | 'center' | 'right')[]
  index?: boolean
  indexHeader?: string
  carousel?: 'single' | 'page'
  autoPlay?: boolean
}

/** 滚动面板配置（兼容旧命名） */
export type ScrollBoardConfig = ScrollTableConfig

export interface MapDataItem {
  name: string
  value: number
}

export interface WaterLevelConfig {
  /** 水位值：单个值或多个水位值数组（历史数据传数组，兼容两者） */
  data: number | number[]
  shape?: string
  waveNum?: number
  waveHeight?: number
  waveOpacity?: number
  formatter?: string
  colors?: string[]
}
