import type { RouteRecordRaw } from 'vue-router'

/**
 * 全站路由表。独立成文件以便测试直接引用真实路由表做回归校验
 * （例如：校验卡片跳转路径不会落入 404 catch-all）。
 */
export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'DataVizHome',
    component: async () => {
      await import('@/utils/echarts-setup')
      return import('@/views/DataVisualizationHomePage.vue')
    },
    meta: { title: '数据可视化' },
  },
  // 大屏展示
  {
    path: '/bigscreen',
    name: 'BigScreenList',
    component: async () => {
      await import('@/utils/echarts-setup')
      return import('@/views/bigscreen/BigScreenListPage.vue')
    },
    meta: { title: '大屏可视化' },
  },
  {
    path: '/bigscreen/:id',
    name: 'BigScreenDetail',
    component: async () => {
      await import('@/utils/echarts-setup')
      return import('@/views/bigscreen/BigScreenDetailPage.vue')
    },
    meta: { title: '大屏详情', hideHeader: true },
    props: true,
  },
  // 图表库
  {
    path: '/charts',
    redirect: { path: '/charts/echarts' },
  },
  {
    path: '/charts/:library',
    name: 'ChartLibrary',
    component: async () => {
      await import('@/utils/echarts-setup')
      return import('@/views/ChartLibraryPage.vue')
    },
    meta: { title: '图表库', keepAliveComponent: 'ChartLibraryPage' },
  },
  {
    path: '/charts/:library/:id',
    name: 'ChartExampleDetail',
    component: async () => {
      await import('@/utils/echarts-setup')
      return import('@/views/ChartExampleDetailPage.vue')
    },
    meta: { title: '图表示例详情' },
    props: true,
  },
  // 历史兼容：原独立大屏入口重定向到统一大屏详情
  {
    path: '/business',
    redirect: { path: '/bigscreen/business-dashboard' },
  },
  {
    path: '/report',
    redirect: { path: '/bigscreen/report-dashboard' },
  },
  {
    path: '/dashboard',
    redirect: { path: '/bigscreen/dashboard' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFoundPage.vue'),
    meta: { title: '页面不存在' },
  },
]
