import { createRouter, createWebHistory } from 'vue-router'
import { routes } from './routes'

const router = createRouter({
  history: createWebHistory(),
  routes,
  // 列表→详情等新导航滚动复位；浏览器前进/后退恢复历史位置
  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition ?? { top: 0 }
  },
})

router.beforeEach((to) => {
  if (to.meta.title) document.title = `${String(to.meta.title)} - DevCanvas Dataviz`
})

router.onError((error, to) => {
  const message = String((error as { message?: string })?.message ?? '')
  if (
    !/Failed to fetch dynamically imported module|Importing a module script failed/.test(message)
  ) {
    return
  }
  // 发版后旧 chunk 失效时刷新一次即可拿到新入口；若刷新后仍失败（文件真的缺失），
  // 不能再次 assign，否则会无限刷新，这里用 sessionStorage 按路径只放行一次。
  const key = `chunk-reload:${to.fullPath}`
  if (sessionStorage.getItem(key)) return
  sessionStorage.setItem(key, '1')
  window.location.assign(to.fullPath)
})

// 导航成功说明新入口可正常加载，清掉标记，后续发版仍能自愈
router.afterEach((to) => {
  sessionStorage.removeItem(`chunk-reload:${to.fullPath}`)
})

export default router
