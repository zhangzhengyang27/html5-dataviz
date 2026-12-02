// 由 scripts/gen-chart-counts.mjs 从 chart-examples/*manifest.ts 生成，勿手改。
// 首页只依赖计数，避免为 7 个数字拉取整个 manifest。
export const CHART_LIBRARY_COUNTS: Record<string, number> = {
  echarts: 348,
  antv: 325,
  three: 400,
  threeWebgpu: 100,
  threeCourse: 105,
  threeXr: 20,
  webgl: 191,
  cesium: 77,
}
