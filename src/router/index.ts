import { createRouter, createWebHistory } from 'vue-router'
import { routes } from './routes'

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
