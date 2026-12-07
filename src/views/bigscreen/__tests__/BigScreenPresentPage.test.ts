import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineAsyncComponent } from 'vue'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { routes } from '@/router/routes'
import { bigscreenList } from '@/config/bigscreenData'
import BigScreenPresentPage from '../BigScreenPresentPage.vue'

// 屏组件全部替换为轻量 stub：放映页只负责"解析 + 渲染"，屏内部行为不归它管
vi.mock('@/config/bigscreenComponents', () => {
  const makeLoader = (id: string) => async () => ({
    template: `<div class="screen-stub" data-screen="${id}" />`,
  })
  return {
    bigscreenComponentMap: new Proxy(
      {},
      { get: (_target, id: string) => makeLoader(String(id)) }
    ),
    getBigscreenAsyncComponent: (id: string) => {
      if (!id) return null
      return defineAsyncComponent(makeLoader(id))
    },
  }
})

async function mountPresent(
  path: string
): Promise<{ wrapper: VueWrapper; router: Router }> {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(BigScreenPresentPage, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

const FIRST_ID = bigscreenList[0]!.id

beforeEach(() => {
  localStorage.removeItem('bigscreen-fit-mode')
})

describe('大屏放映页骨架', () => {
  it('纯净契约：DOM 只有屏组件本体，无站点 chrome', async () => {
    const { wrapper } = await mountPresent(`/bigscreen/${FIRST_ID}/present`)
    expect(wrapper.find('.screen-stub').exists(), '屏组件应渲染').toBe(true)
    const html = wrapper.html()
    for (const forbidden of [
      'app-header',
      'bigscreen-control',
      'bigscreen-overlay',
      'trust-badge',
      'spinner',
    ]) {
      expect(html.includes(forbidden), `放映 DOM 不应含 ${forbidden}`).toBe(false)
    }
  })

  it('fit：URL 参数优先并写入本地偏好', async () => {
    await mountPresent(`/bigscreen/${FIRST_ID}/present?fit=cover`)
    expect(localStorage.getItem('bigscreen-fit-mode')).toBe('cover')
    localStorage.removeItem('bigscreen-fit-mode')
  })

  it('非法 id：replace 回详情路由（由详情页展示未找到态）', async () => {
    const { router } = await mountPresent('/bigscreen/not-exist-xyz/present')
    // 跳转目标是懒加载的详情页 chunk（连带整张屏组件图），flushPromises 等不到，
    // 用 vi.waitFor 轮询路由落点
    await vi.waitFor(
      () => {
        expect(router.currentRoute.value.name).toBe('BigScreenDetail')
      },
      { timeout: 10_000 }
    )
    expect(router.currentRoute.value.params.id).toBe('not-exist-xyz')
  })

  it('document.title 带屏名与放映标记', async () => {
    await mountPresent(`/bigscreen/${FIRST_ID}/present`)
    expect(document.title).toBe(`${bigscreenList[0]!.title} · 放映 - DevCanvas Dataviz`)
  })
})
