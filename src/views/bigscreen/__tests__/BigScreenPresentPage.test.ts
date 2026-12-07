import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

// 直挂组件不随路由导航卸载：逐个记录并在 afterEach 卸载，
// 否则 keydown 监听器跨用例累积（一次按键触发 N 个旧实例的处理器）
const mounted: VueWrapper[] = []

async function mountPresent(
  path: string
): Promise<{ wrapper: VueWrapper; router: Router }> {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(BigScreenPresentPage, { global: { plugins: [router] } })
  mounted.push(wrapper)
  await flushPromises()
  return { wrapper, router }
}

afterEach(() => {
  while (mounted.length) mounted.pop()!.unmount()
  document.title = ''
})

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

// Fullscreen API 在 happy-dom 下按需伪造；用完恢复
function mockFullscreen() {
  let current: Element | null = null
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => current,
  })
  document.documentElement.requestFullscreen = vi.fn(async () => {
    current = document.documentElement
  }) as typeof document.documentElement.requestFullscreen
  document.exitFullscreen = vi.fn(async () => {
    current = null
  }) as typeof document.exitFullscreen
  return {
    restore: () => {
      current = null
      // @ts-expect-error 测试后清理自定义 getter
      delete (document as Partial<Document>).fullscreenElement
      vi.restoreAllMocks()
    },
  }
}

describe('全屏状态机', () => {
  it('进入放映即请求全屏（借入口点击留下的手势）', async () => {
    const fs = mockFullscreen()
    const reqSpy = vi.spyOn(document.documentElement, 'requestFullscreen')
    await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    expect(reqSpy).toHaveBeenCalledTimes(1)
    fs.restore()
  })

  it('请求被拒绝时静默降级，不报错', async () => {
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => null,
    })
    document.documentElement.requestFullscreen = vi.fn(async () => {
      throw new Error('NotAllowedError')
    }) as typeof document.documentElement.requestFullscreen
    const { wrapper } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    await flushPromises()
    expect(wrapper.find('.screen-stub').exists()).toBe(true)
    vi.restoreAllMocks()
    // @ts-expect-error 清理
    delete (document as Partial<Document>).fullscreenElement
  })

  it('F 切换全屏；全屏中第一次 Esc 只退全屏；抑制窗口后的 Esc 退放映', async () => {
    const fs = mockFullscreen()
    const { wrapper, router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    const reqSpy = vi.mocked(document.documentElement.requestFullscreen)
    // 入口已请求过一次全屏（current = documentElement），F 是 toggle：第一次按下先退出
    await fireKey('f')
    expect(document.exitFullscreen).toHaveBeenCalledTimes(1)
    expect(reqSpy).toHaveBeenCalledTimes(1)

    // 再按 F：重新进入全屏
    await fireKey('f')
    expect(reqSpy).toHaveBeenCalledTimes(2)

    // 全屏态下 Esc 只退全屏，不退放映
    await fireKey('Escape')
    expect(document.exitFullscreen).toHaveBeenCalledTimes(2)
    expect(router.currentRoute.value.name).toBe('BigScreenPresent')

    // 350ms 抑制窗口内：第二个 Esc 不触发退出
    await fireKey('Escape')
    expect(router.currentRoute.value.name).toBe('BigScreenPresent')

    // 窗口过后：退放映
    await new Promise((resolve) => setTimeout(resolve, 400))
    await fireKey('Escape')
    await vi.waitFor(
      () => {
        expect(router.currentRoute.value.name).toBe('BigScreenDetail')
      },
      { timeout: 10_000 }
    )
    wrapper.unmount()
    fs.restore()
  })

  it('卸载时若仍处于全屏则一并退出（onUnmounted 兜底，覆盖非 Esc 退出路径）', async () => {
    const fs = mockFullscreen()
    const { wrapper } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    // 入口请求已把 mock 的 current 置为 documentElement（处于全屏态）
    expect(document.exitFullscreen).not.toHaveBeenCalled()
    wrapper.unmount()
    expect(document.exitFullscreen).toHaveBeenCalledTimes(1)
    fs.restore()
  })

  it('速查浮层点击页面任意处也会关闭（规格 §3.3）', async () => {
    const { wrapper } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    await fireKey('?')
    expect(wrapper.find('.present-cheat').exists()).toBe(true)
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(wrapper.find('.present-cheat').exists()).toBe(false)
  })

  it('Ctrl+F / Cmd+F 不触发全屏切换（只有裸 F 才是放映快捷键）', async () => {
    const fs = mockFullscreen()
    const { router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    const before = vi.mocked(document.documentElement.requestFullscreen).mock.calls.length
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true })
    )
    await flushPromises()
    expect(vi.mocked(document.documentElement.requestFullscreen).mock.calls.length).toBe(before)
    expect(document.exitFullscreen).not.toHaveBeenCalled()
    expect(router.currentRoute.value.name).toBe('BigScreenPresent')
    fs.restore()
  })

  it('原生退出全屏后放映保持：同一次 Esc 不得连退两层（fullscreenchange 武装）', async () => {
    const fs = mockFullscreen()
    const { router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    // 入口请求已进入全屏；模拟浏览器原生退出（不经我们的 exitFullscreen 分支）：
    // 直接把 fullscreenElement 置空并派发 fullscreenchange，随后才送达 Esc 键
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => null,
    })
    document.dispatchEvent(new Event('fullscreenchange'))
    await flushPromises()
    await fireKey('Escape')
    // 关键断言：仍在放映（只退了全屏），而不是连放映一起退出
    expect(router.currentRoute.value.name).toBe('BigScreenPresent')
    // 抑制窗口后正常退出放映
    await new Promise((resolve) => setTimeout(resolve, 400))
    await fireKey('Escape')
    await vi.waitFor(
      () => {
        expect(router.currentRoute.value.name).toBe('BigScreenDetail')
      },
      { timeout: 10_000 }
    )
    fs.restore()
  })
})
