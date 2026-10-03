import { defineAsyncComponent, type Component } from 'vue'

/**
 * 全站 <v-chart> 的统一注册源。
 *
 * 背景：38 个大屏组件在模板里写 <v-chart>，但 vue-echarts 从未注册，图表静默空白
 * （与 2026-10-03 EChartDemo 修复的是同一类缺注册问题）。此处全局注册一个懒加载版：
 * echarts 全量与 vue-echarts 均走动态 import，不进首屏入口 chunk，
 * 只有真正渲染到 v-chart 的页面（各大屏、示例沙箱）才会拉取图表 chunk。
 */
export const VChart: Component = defineAsyncComponent(async () => {
  await import('echarts')
  return (await import('vue-echarts')).default
})
