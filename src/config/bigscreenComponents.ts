import type { Component } from 'vue'

/**
 * 大屏 id → 页面组件懒加载器。
 * id 清单必须与 config/bigscreenData.ts 的 bigscreenList 一一对应，
 * 两边不漂移由 src/config/__tests__/bigscreenComponents.test.ts 锁定。
 * 动态 import 返回模块命名空间（含 .default），与 vue 异步组件约定一致。
 */
export const bigscreenComponentMap: Record<
  string,
  () => Promise<Component | { default: Component }>
> = {
  'business-dashboard': () => import('@/views/bigscreen/business/BusinessDashboardPage.vue'),
  'report-dashboard': () => import('@/views/bigscreen/report/ReportDashboardPage.vue'),
  dashboard: () => import('@/views/bigscreen/dashboard/DashboardPage.vue'),
  'cool-data-center': () =>
    import('@/views/bigscreen/cool-data-center/CoolDataCenterPage.vue'),
  'smart-center-stats': () =>
    import('@/views/bigscreen/smart-center-stats/SmartCenterStatsPage.vue'),
  'pressure-vessel': () => import('@/views/bigscreen/pressure-vessel/PressureVesselPage.vue'),
  'police-monitor': () => import('@/views/bigscreen/police-monitor/PoliceMonitorPage.vue'),
  'bank-data-viz': () => import('@/views/bigscreen/bank-data-viz/BankDataVizPage.vue'),
  'fire-monitor': () => import('@/views/bigscreen/fire-monitor/FireMonitorPage.vue'),
  'tea-traceability': () =>
    import('@/views/bigscreen/tea-traceability/TeaTraceabilityPage.vue'),
  'sales-analysis': () => import('@/views/bigscreen/sales-analysis/SalesAnalysisPage.vue'),
  'logistics-center': () =>
    import('@/views/bigscreen/logistics-center/LogisticsCenterPage.vue'),
  'command-center': () => import('@/views/bigscreen/command-center/CommandCenterPage.vue'),
  'data-analysis-template': () =>
    import('@/views/bigscreen/data-analysis-template/DataAnalysisTemplatePage.vue'),
  'nature-reserve': () => import('@/views/bigscreen/nature-reserve/NatureReservePage.vue'),
  'sc-datav-demo0': () => import('@/views/bigscreen/sc-datav-demo0/ScDatavDemo0Page.vue'),
  'sc-datav-demo1': () => import('@/views/bigscreen/sc-datav-demo1/ScDatavDemo1Page.vue'),
  'sc-datav-demo2': () => import('@/views/bigscreen/sc-datav-demo2/ScDatavDemo2Page.vue'),
  'sc-datav-demo3': () => import('@/views/bigscreen/sc-datav-demo3/ScDatavDemo3Page.vue'),
  'echarts-vision': () => import('@/views/bigscreen/echarts-vision/EchartsVisionPage.vue'),
  'mobile-sales-dashboard': () =>
    import('@/views/bigscreen/mobile-sales-dashboard/MobileSalesDashboardPage.vue'),
  'ioftv-bigscreen': () => import('@/views/bigscreen/ioftv-screen/IoftvScreenPage.vue'),
}
