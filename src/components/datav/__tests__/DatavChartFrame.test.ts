import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import DatavChartFrame from '../DatavChartFrame.vue'

const mountFrame = (props: Record<string, unknown> = {}) =>
  mount(DatavChartFrame, {
    props,
    slots: { default: '<div class="chart-slot">chart</div>' },
  })

describe('DatavChartFrame 状态契约', () => {
  it('loading 时只显示加载态，不挂载图表 slot', () => {
    const wrapper = mountFrame({ loading: true })
    expect(wrapper.text()).toContain('图表加载中')
    expect(wrapper.find('.chart-slot').exists()).toBe(false)
    wrapper.unmount()
  })

  it('error 优先级高于 loading，且展示错误文案', () => {
    const wrapper = mountFrame({ loading: true, error: '数据源不可用' })
    expect(wrapper.text()).toContain('数据源不可用')
    expect(wrapper.find('.chart-slot').exists()).toBe(false)
    wrapper.unmount()
  })

  it('empty 时显示空态而不是空白 canvas', () => {
    const wrapper = mountFrame({ empty: true })
    expect(wrapper.text()).toContain('暂无数据')
    expect(wrapper.find('.chart-slot').exists()).toBe(false)
    wrapper.unmount()
  })
})
