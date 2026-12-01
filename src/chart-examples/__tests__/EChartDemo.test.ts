import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

// vue-echarts 打桩：expose 一个假实例（chart + setOption），模拟底层 ECharts 就绪
const { fakeChart, calls, glImported } = vi.hoisted(() => {
  const calls: { setOption: unknown[][] } = { setOption: [] }
  const glImported = { value: false }
  const fakeChart = {
    setOption: (...args: unknown[]) => {
      calls.setOption.push(args)
    },
    getOption: () => ({}),
    on: () => {},
    off: () => {},
    resize: () => {},
    dispose: () => {},
  }
  return { fakeChart, calls, glImported }
})

// 模拟 echarts-gl 的“导入即注册”副作用；只验证 EChartDemo 会在实例就绪前触发导入
vi.mock('echarts-gl', () => {
  glImported.value = true
  return {}
})

vi.mock('vue-echarts', () => ({
  default: {
    name: 'VChart',
    template: '<div class="v-chart-stub" />',
    setup(_props: unknown, { expose }: { expose: (o: object) => void }) {
      expose({
        chart: fakeChart,
        setOption: (opt: unknown, opts?: unknown) => fakeChart.setOption(opt, opts),
      })
    },
  },
}))

import EChartDemo from '../EChartDemo.vue'

beforeEach(() => {
  calls.setOption.length = 0
  vi.clearAllMocks()
})

describe('EChartDemo（294 个本地示例的执行契约）', () => {
  it('静态 option 模式：实例就绪后直接 setOption', async () => {
    const option = { series: [{ type: 'line', data: [1, 2, 3] }] }
    const wrapper = mount(EChartDemo, { props: { option } })
    await vi.waitFor(() => {
      expect(wrapper.find('.echart-demo__state').exists()).toBe(false)
    })
    expect(calls.setOption.length).toBeGreaterThan(0)
    expect(calls.setOption.at(-1)?.[0]).toEqual(option)
  })

  it('gl 属性在创建实例前导入 echarts-gl（18 个 GL 示例冷启动回归）', async () => {
    glImported.value = false
    const wrapper = mount(EChartDemo, {
      props: { option: { series: [{ type: 'bar3D', data: [] }] }, gl: true },
    })
    await vi.waitFor(() => expect(glImported.value).toBe(true))
    expect(wrapper.find('.echart-demo__state--error').exists()).toBe(false)
    wrapper.unmount()
  })

  it('onReady 返回 option 时交给实例 setOption；ctx 提供完整工具面', async () => {
    const onReady = vi.fn((ctx) => {
      expect(ctx.echarts).toBeTruthy()
      expect(typeof ctx.setOption).toBe('function')
      expect(typeof (ctx.myChart as Record<string, unknown>).resize).toBe('function')
      return { series: [{ type: 'bar' }] }
    })
    mount(EChartDemo, { props: { onReady } })
    await vi.waitFor(() => {
      expect(onReady).toHaveBeenCalled()
      expect(calls.setOption.at(-1)?.[0]).toEqual({ series: [{ type: 'bar' }] })
    })
  })

  it('setup 的返回清理函数在卸载时执行', async () => {
    const cleanup = vi.fn((): void => {})
    const setup = vi.fn(async (): Promise<void | (() => void)> => cleanup)
    const wrapper = mount(EChartDemo, { props: { setup } })
    await vi.waitFor(() => expect(setup).toHaveBeenCalled())
    expect(cleanup).not.toHaveBeenCalled()
    wrapper.unmount()
    expect(cleanup).toHaveBeenCalledTimes(1)
  })

  it('setup 抛错进入错误态（可重试），重试成功后恢复', async () => {
    let attempts = 0
    const setupImpl = async (): Promise<void | (() => void)> => {
      attempts++
      if (attempts === 1) throw new Error('模拟故障')
    }
    const setup = vi.fn(setupImpl)
    const wrapper = mount(EChartDemo, { props: { setup } })

    await vi.waitFor(() => {
      expect(wrapper.find('.echart-demo__state--error').exists()).toBe(true)
    })
    expect(wrapper.text()).toContain('模拟故障')
    expect(wrapper.emitted('error')?.length).toBeGreaterThan(0)

    // 点击重试：setup 第二次成功，错误态消失
    await wrapper.find('.echart-demo__state--error button').trigger('click')
    await vi.waitFor(() => {
      expect(wrapper.find('.echart-demo__state--error').exists()).toBe(false)
    })
    expect(setup).toHaveBeenCalledTimes(2)
  })
})
