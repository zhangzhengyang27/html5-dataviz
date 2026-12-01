// 由 scripts/gen-chart-counts.mjs 从 chart-examples/*manifest.ts 生成，勿手改。
// 首页只依赖计数，避免为 5 个数字拉取整个 manifest。
export const CHART_LIBRARY_COUNTS: Record<string, number> = {
  echarts: 348,
  antv: 325,
  three: 971,
  webgl: 191,
  cesium: 77,
}
