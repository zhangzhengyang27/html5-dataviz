import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { routes } from '@/router/routes'
import BigScreenDetailPage from '../BigScreenDetailPage.vue'

vi.mock('@/components/common/AppIcon.vue', () => ({
  default: { name: 'AppIcon', template: '<i />' },
}))
vi.mock('@/components/common/AppButton.vue', () => ({
  default: {
    name: 'AppButton',
    template: '<button @click="$emit(\'click\')"><slot /></button>',
    emits: ['click'],
  },
}))

async function buildRouterAt(path: string): Promise<Router> {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()
  return router
}

describe('BigScreenDetailPage 返回列表', () => {
  it('未找到大屏时点击"返回列表"回到 /bigscreen（不得使用旧站前缀）', async () => {
    const router = await buildRouterAt('/bigscreen/no-such-screen')
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)
    const wrapper = mount(BigScreenDetailPage, { global: { plugins: [router] } })

    const backButton = wrapper
      .findAll('button')
      .find((b) => b.text().includes('返回列表'))
    expect(backButton, '未找到态应渲染"返回列表"按钮').toBeTruthy()
    await backButton!.trigger('click')

    const target = pushSpy.mock.calls.at(-1)?.[0]
    expect(target, '点击返回必须触发跳转').toBeTruthy()
    const resolved = router.resolve(target!)
    expect(resolved.name).toBe('BigScreenList')
    expect(resolved.path).toBe('/bigscreen')
  })
})
