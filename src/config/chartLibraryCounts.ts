// 由 scripts/gen-chart-counts.mjs 从 data/charts/*.json 生成，勿手改。
// 首页只依赖计数，避免为几个数字拉取整个 manifest。
export const CHART_LIBRARY_COUNTS: Record<string, number> = {
  three: 400,
  threeWebgpu: 100,
  threeCourse: 105,
  threeXr: 20,
  webgl: 150,
  cesium: 60,
}
