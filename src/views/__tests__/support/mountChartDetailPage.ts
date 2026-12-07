import { vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from '@/router/routes'

/**
 * 经 <router-view/> 挂载图表详情页（而非直挂页面组件）：显式路由记录的
 * props 函数才会真正注入 library，完整覆盖真实导航路径。
 * 示例数据由各测试文件的 vi.mock('@/composables/useLocalExample') 提供。
 * 需要断言焦点时传 attachTo：游离节点调用 focus() 不会改变 document.activeElement。
 */
export async function mountPageAt(path: string, options: { attachTo?: Element } = {}) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()
  const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)
  const wrapper = mount(
    { template: '<router-view />' },
    { global: { plugins: [router] }, attachTo: options.attachTo }
  )
  await vi.dynamicImportSettled()
  await new Promise((resolve) => setTimeout(resolve, 0))
  return { wrapper, router, pushSpy }
}
