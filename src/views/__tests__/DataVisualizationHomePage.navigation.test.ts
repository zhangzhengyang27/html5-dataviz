import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { routes } from '@/router/routes'
import DataVisualizationHomePage from '../DataVisualizationHomePage.vue'

vi.mock('@/components/common/AppIcon.vue', () => ({
  default: { name: 'AppIcon', template: '<i />' },
}))
vi.mock('@/components/common/CategoryChips.vue', () => ({
  default: {
    name: 'CategoryChips',
    props: ['items', 'modelValue'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))

async function buildRouter(): Promise<Router> {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push('/')
  await router.isReady()
  return router
}

/** 挂载首页并拦截 router.push，返回（spy, wrapper）。 */
async function mountHome() {
  const router = await buildRouter()
  const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)
  const wrapper = mount(DataVisualizationHomePage, { global: { plugins: [router] } })
  return { pushSpy, wrapper, router }
}

describe('首页模块卡导航', () => {
  it('存在可点击的模块卡', async () => {
    const { wrapper } = await mountHome()
    const cards = wrapper.findAll('.home-card')
    expect(cards.length).toBeGreaterThan(0)
    const enabled = cards.filter((c) => c.attributes('aria-disabled') !== 'true')
    expect(enabled.length).toBeGreaterThan(0)
  })

  it('每张可用卡片的跳转都必须命中真实路由表（不得落入 404 catch-all）', async () => {
    const { pushSpy, wrapper, router } = await mountHome()
    const cards = wrapper.findAll('.home-card')
    const enabled = cards.filter((c) => c.attributes('aria-disabled') !== 'true')

    for (const card of enabled) {
      await card.trigger('click')
      const target = pushSpy.mock.calls.at(-1)?.[0]
      expect(target, '卡片点击必须触发跳转').toBeTruthy()
      const resolved = router.resolve(target!)
      expect(
        resolved.name,
        `跳转 ${String(target)} 落入了 404 catch-all，路由表中不存在该路径`
      ).not.toBe('NotFound')
    }
  })

  it('模块卡与大屏 + 3 个图表库一一对应，跳转路径正确', async () => {
    const { pushSpy, wrapper, router } = await mountHome()
    const cards = wrapper.findAll('.home-card')
    const enabled = cards.filter((c) => c.attributes('aria-disabled') !== 'true')

    const pushedPaths: string[] = []
    for (const card of enabled) {
      await card.trigger('click')
      const target = pushSpy.mock.calls.at(-1)?.[0]
      pushedPaths.push(router.resolve(target!).path)
    }
    // 数据驱动派生：大屏卡 + chartLibraries 全部 3 库（three/webgl/cesium）
    expect(pushedPaths).toEqual(['/bigscreen', '/charts/three', '/charts/webgl', '/charts/cesium'])
  })

  it('Hero 统计：示例 835（three 四段 + webgl + cesium）、图表库 3', async () => {
    const { wrapper } = await mountHome()
    const values = wrapper.findAll('.home-hero__stats dd').map((dd) => dd.text())
    expect(values).toEqual(['835', '3', '22'])
  })
})
