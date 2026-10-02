import type {
  IconName,
  DigitalFlopConfig,
  RankingConfig,
  ScrollBoardConfig,
  WaterLevelConfig,
  MapDataItem,
} from '@/types/datav'

export type {
  IconName,
  DigitalFlopConfig,
  RankingConfig,
  ScrollBoardConfig,
  WaterLevelConfig,
  MapDataItem,
}

/** 统计卡片数据 */
export interface StatCardItem {
  title: string
  icon: IconName
  color: string
  number: DigitalFlopConfig
}

/** 环形进度图配色 */
export interface RateColorData {
  textStyle: string
  series: {
    color: string[]
    dataColor: { normal: string; shadowColor: string }
  }
}

/** 环形进度图数据 */
export interface RateItem {
  tips: number
  colorData: RateColorData
}

/** 底部左侧图表数据（柱状图+折线图） */
export interface BottomLeftData {
  category: string[]
  lineData: number[]
  barData: number[]
  rateData: number[]
}

/** 底部右侧图表数据（雷达图+折线图+柱状图） */
export interface BottomRightData {
  year: number
  weekCategory: string[]
  radarData: number[][]
  radarDataAvg: number[][]
  maxData: number
  weekMaxData: number[]
  weekLineData: number[]
}

/** 南丁格尔玫瑰图数据 */
export interface RoseChartData {
  xData: string[]
  seriesData: { value: number; name: string }[]
}

/** 雷达图数据 */
export interface RadarChartData {
  indicatorData: { name: string; max: number }[]
  dataBJ: number[][]
  dataGZ: number[][]
  dataSH: number[][]
}

/** 胶囊图配置 */
export interface CapsuleChartData {
  data: { name: string; value: number }[]
}

/** 构建统计数据项 */
export interface BuildStatItem {
  number: DigitalFlopConfig
  text: string
}
