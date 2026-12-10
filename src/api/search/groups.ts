import type { SearchItemType } from './types'

export const SEARCH_GROUP_LABELS: Record<string, string> = {
  bigscreen: '大屏模板',
  three: 'Three.js',
  webgl: 'WebGL',
  cesium: 'Cesium',
}

const CHART_GROUP_ORDER = ['three', 'webgl', 'cesium']

/** 大屏查询把大屏放最前；普通查询先给图表示例，再给大屏，避免 22 条模板压住 769 条示例。 */
export function getGroupOrder(output?: SearchItemType): string[] {
  return output === 'bigscreen'
    ? ['bigscreen', ...CHART_GROUP_ORDER]
    : [...CHART_GROUP_ORDER, 'bigscreen']
}
