import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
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

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  if (to.meta.title) document.title = `${String(to.meta.title)} - DevCanvas Dataviz`
})

router.onError((error, to) => {
  const message = String((error as { message?: string })?.message ?? '')
  if (
    /Failed to fetch dynamically imported module|Importing a module script failed/.test(message)
  ) {
    window.location.assign(to.fullPath)
  }
})

export default router
