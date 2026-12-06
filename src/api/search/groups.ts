import type { SearchItemType } from './types'

export const SEARCH_GROUP_LABELS: Record<string, string> = {
  bigscreen: '大屏模板',
  echarts: 'ECharts',
  antv: 'AntV',
  three: 'Three.js',
  webgl: 'WebGL',
  cesium: 'Cesium',
}

const CHART_GROUP_ORDER = ['echarts', 'antv', 'three', 'webgl', 'cesium']

/** 大屏查询把大屏放最前；普通查询先给图表，再给大屏，避免 22 条模板压住 1,332 条示例。 */
export function getGroupOrder(output?: SearchItemType): string[] {
  return output === 'bigscreen'
    ? ['bigscreen', ...CHART_GROUP_ORDER]
    : [...CHART_GROUP_ORDER, 'bigscreen']
}
