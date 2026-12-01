import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { useCompactBigScreen } from '../composables/useCompactBigScreen'

function makeMatchMedia(matches: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const query = {
    matches,
    media: '(max-width: 1024px)',
    addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.add(listener)
    },
    removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.delete(listener)
    },
  }
  return { query, listeners }
}

describe('useCompactBigScreen', () => {
  it('按 matchMedia 初始值决定是否挂载数据面板', () => {
    const { query } = makeMatchMedia(true)
    vi.stubGlobal('matchMedia', vi.fn(() => query))
    const Probe = defineComponent({
      setup() {
        const isCompact = useCompactBigScreen()
        return () => h('div', isCompact.value ? 'compact' : 'wide')
      },
    })
    expect(mount(Probe).text()).toBe('compact')
    vi.unstubAllGlobals()
  })

  it('监听媒体查询变化，旋转/缩放后能重新挂载', async () => {
    const { query, listeners } = makeMatchMedia(false)
    vi.stubGlobal('matchMedia', vi.fn(() => query))
    const Probe = defineComponent({
      setup() {
        const isCompact = useCompactBigScreen()
        return () => h('div', isCompact.value ? 'compact' : 'wide')
      },
    })
    const wrapper = mount(Probe)
    expect(wrapper.text()).toBe('wide')
    listeners.forEach((listener) => listener({ matches: true } as MediaQueryListEvent))
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toBe('compact')
    vi.unstubAllGlobals()
  })
})
