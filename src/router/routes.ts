import type { RouteRecordRaw } from 'vue-router'

/**
 * 全站路由表。独立成文件以便测试直接引用真实路由表做回归校验
 * （例如：校验卡片跳转路径不会落入 404 catch-all）。
 */
export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'DataVizHome',
    component: () => import('@/views/DataVisualizationHomePage.vue'),
    meta: { title: '数据可视化' },
  },
  // 任务型集合：首页“按场景找”的落地页
  {
    path: '/collections',
    redirect: { path: '/#scenarios' },
  },
  {
    path: '/collections/:id',
    name: 'CollectionPage',
    component: () => import('@/views/CollectionPage.vue'),
    meta: { title: '场景集合' },
  },
  // 大屏展示
  {
    path: '/bigscreen',
    name: 'BigScreenList',
    component: () => import('@/views/bigscreen/BigScreenListPage.vue'),
    meta: { title: '大屏可视化' },
  },
  {
    path: '/bigscreen/:id',
    name: 'BigScreenDetail',
    component: () => import('@/views/bigscreen/BigScreenDetailPage.vue'),
    meta: { title: '大屏详情', hideHeader: true },
    props: true,
  },
  {
    path: '/bigscreen/:id/present',
    name: 'BigScreenPresent',
    component: () => import('@/views/bigscreen/BigScreenPresentPage.vue'),
    meta: { title: '大屏放映', hideHeader: true },
  },
  // 图表库
  {
    path: '/charts',
    redirect: { path: '/charts/three' },
  },
  {
    path: '/charts/:library',
    name: 'ChartLibrary',
    component: () => import('@/views/ChartLibraryPage.vue'),
    meta: { title: '图表库', keepAliveComponent: 'ChartLibraryPage' },
  },
  // three/webgl/cesium 详情页沉浸式（整页示例，无顶部导航）：
  // meta.hideHeader 驱动 App.vue 卸载 AppHeader（与大屏详情同机制）。
  // 静态段路径没有 :library 参数，用 props 函数显式注入库名。
  // 2026-12-06 echarts/antv 示例下架后不再有通用的 /charts/:library/:id 记录：
  // 已下架库的详情地址由 catch-all 落入 NotFound。
  {
    path: '/charts/three/:id',
    name: 'ChartExampleDetailThree',
    component: () => import('@/views/ChartExampleDetailPage.vue'),
    meta: { title: '图表示例详情', hideHeader: true },
    props: (route) => ({ library: 'three', id: String(route.params.id) }),
  },
  {
    path: '/charts/webgl/:id',
    name: 'ChartExampleDetailWebGL',
    component: () => import('@/views/ChartExampleDetailPage.vue'),
    meta: { title: '图表示例详情', hideHeader: true },
    props: (route) => ({ library: 'webgl', id: String(route.params.id) }),
  },
  {
    path: '/charts/cesium/:id',
    name: 'ChartExampleDetailCesium',
    component: () => import('@/views/ChartExampleDetailPage.vue'),
    meta: { title: '图表示例详情', hideHeader: true },
    props: (route) => ({ library: 'cesium', id: String(route.params.id) }),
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
