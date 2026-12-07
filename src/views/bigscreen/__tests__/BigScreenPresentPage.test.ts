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
const KEY_IDS = bigscreenList.map((s) => s.id)

function fireKey(key: string) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  return flushPromises()
}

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

describe('键盘状态机', () => {
  it('→ 下一个、← 上一个，路由随屏切换且保留 fit', async () => {
    const { router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present?fit=cover`)
    await fireKey('ArrowRight')
    expect(router.currentRoute.value.params.id).toBe(KEY_IDS[2])
    expect(router.currentRoute.value.query.fit).toBe('cover')
    await fireKey('ArrowLeft')
    expect(router.currentRoute.value.params.id).toBe(KEY_IDS[1])
  })

  it('不循环：首屏 ← 无反应、末屏 → 无反应', async () => {
    const first = await mountPresent(`/bigscreen/${KEY_IDS[0]}/present`)
    await fireKey('ArrowLeft')
    expect(first.router.currentRoute.value.params.id).toBe(KEY_IDS[0])

    const last = await mountPresent(`/bigscreen/${KEY_IDS.at(-1)}/present`)
    await fireKey('ArrowRight')
    expect(last.router.currentRoute.value.params.id).toBe(KEY_IDS.at(-1))
  })

  it('Space / PageDown / PageUp 不绑定切换（留给 report 屏滚动）', async () => {
    const { router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    for (const key of [' ', 'PageDown', 'PageUp']) {
      await fireKey(key)
      expect(router.currentRoute.value.params.id, `按键 ${key} 不应切屏`).toBe(KEY_IDS[1])
    }
  })

  it('Esc 退出放映回详情页（携带 fit）', async () => {
    const { wrapper, router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present?fit=cover`)
    await fireKey('Escape')
    // 详情页是懒加载 chunk（连带整张屏组件图），轮询路由落点
    await vi.waitFor(
      () => {
        expect(router.currentRoute.value.name).toBe('BigScreenDetail')
      },
      { timeout: 10_000 }
    )
    expect(router.currentRoute.value.params.id).toBe(KEY_IDS[1])
    expect(router.currentRoute.value.query.fit).toBe('cover')
    wrapper.unmount()
  })

  it('? 显示速查浮层；任意其它按键收起且该按键不再生效', async () => {
    const { wrapper, router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    await fireKey('?')
    expect(wrapper.find('.present-cheat').exists()).toBe(true)
    await fireKey('ArrowRight')
    expect(wrapper.find('.present-cheat').exists()).toBe(false)
    // 被速查收起的这次按键不生效
    expect(router.currentRoute.value.params.id).toBe(KEY_IDS[1])
  })

  it('速查浮层 5 秒后自动消失', async () => {
    vi.useFakeTimers()
    const { wrapper } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    await fireKey('?')
    expect(wrapper.find('.present-cheat').exists()).toBe(true)
    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.present-cheat').exists()).toBe(false)
    vi.useRealTimers()
  })

  it('输入框聚焦时不劫持键盘', async () => {
    const { router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    const input = document.createElement('input')
    document.body.appendChild(input)
    input.focus()
    // 真实键事件的 target 是聚焦元素；冒泡到 window 后守卫按 target 放行
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe(KEY_IDS[1])
    input.remove()
  })
})
