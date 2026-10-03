import { describe, it, expect } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { useTheme } from '../useTheme'

// 模拟 AppHeader：setup 中调用 useTheme（watch 注册在组件作用域）
const ThemeProbe = defineComponent({
  setup(_, { expose }) {
    const { toggleTheme } = useTheme()
    expose({ toggleTheme })
    return () => h('div', { class: 'theme-probe' })
  },
})

describe('useTheme 主题 watch 生命周期', () => {
  it('首个宿主组件卸载后，主题切换仍须改写根元素（大屏 hideHeader 卸载头部场景）', async () => {
    const first = mount(ThemeProbe)
    await first.unmount()

    // 模拟访问 /bigscreen/:id（hideHeader 卸载 AppHeader）后返回普通页重新挂载
    const second = mount(ThemeProbe)
    const root = document.documentElement
    const before = root.getAttribute('data-theme')
    ;(second.vm as unknown as { toggleTheme: () => void }).toggleTheme()
    await nextTick()

    expect(root.getAttribute('data-theme')).not.toBe(before)
    expect(root.classList.contains(themeValueAfterToggle(before))).toBe(true)
    second.unmount()
  })
})

function themeValueAfterToggle(before: string | null): string {
  return before === 'dark' ? 'light' : 'dark'
}
