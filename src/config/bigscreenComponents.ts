import { defineAsyncComponent, type Component } from 'vue'
import BigScreenLoading from '@/views/bigscreen/components/BigScreenLoading.vue'
import BigScreenLoadError from '@/views/bigscreen/components/BigScreenLoadError.vue'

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

const asyncCache = new Map<string, Component>()

/**
 * 屏组件的异步解析缓存（详情页与放映页共用，避免同一屏重复建包装组件）。
 * chrome：详情页形态，带加载壳 / 失败态与 15s 超时；
 * bare：放映页形态，纯净契约——加载期就是空（纯背景色），错误交由详情页排查。
 * 未知 id 返回 null，由调用方决定展示什么。
 */
export function getBigscreenAsyncComponent(
  id: string,
  style: 'chrome' | 'bare' = 'chrome'
): Component | null {
  const loader = bigscreenComponentMap[id]
  if (!loader) return null
  const key = `${style}:${id}`
  let comp = asyncCache.get(key)
  if (!comp) {
    comp =
      style === 'chrome'
        ? defineAsyncComponent({
            loader,
            loadingComponent: BigScreenLoading,
            errorComponent: BigScreenLoadError,
            delay: 0,
            timeout: 15_000,
          })
        : defineAsyncComponent(loader)
    asyncCache.set(key, comp)
  }
  return comp
}
