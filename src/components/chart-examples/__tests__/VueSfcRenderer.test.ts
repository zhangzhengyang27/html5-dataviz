import { describe, it, expect, vi, beforeEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import VueSfcRenderer from '../VueSfcRenderer.vue'
import { compileSfcToComponent } from '@/utils/sfcRuntime'
import { registerSfcComponent } from '@/utils/sfc-modules'

vi.mock('@/utils/sfcRuntime', () => ({
  compileSfcToComponent: vi.fn(),
}))
// 注册函数可被测试开关打断：模拟沙箱 v-chart 懒注册的瞬时失败与恢复
vi.mock('@/utils/sfc-modules', () => ({
  registerSfcComponent: vi.fn((_: string) => {
    if ((globalThis as { __REGISTER_FAIL__?: boolean }).__REGISTER_FAIL__ === true) {
      throw new Error('模拟沙箱 v-chart 注册失败')
    }
  }),
}))
// ensureSandboxVChart 会动态拉这两个模块，用轻量 stub 避免引入真实 echarts
vi.mock('vue-echarts', () => ({ default: { name: 'VChartMock' } }))
vi.mock('echarts', () => ({}))

function makeComp(label: string) {
  return defineComponent({
    name: `Comp-${label}`,
    render: () => h('div', { class: 'compiled' }, label),
  })
}

const rafTick = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

describe('VueSfcRenderer 编译竞态防护', () => {
  beforeEach(() => {
    vi.mocked(compileSfcToComponent).mockReset()
    vi.mocked(registerSfcComponent).mockClear()
    delete (globalThis as { __REGISTER_FAIL__?: boolean }).__REGISTER_FAIL__
    // happy-dom 无真实布局：stub 高度让 compileWhenReady 的 rAF 等待首轮通过
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      height: 100,
      width: 100,
      top: 0,
      left: 0,
      right: 100,
      bottom: 100,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect)
  })

  it('编译进行中切换源码：新源码胜出，旧编译完成后不得回填', async () => {
    let releaseFirst!: () => void
    const firstGate = new Promise<void>((resolve) => (releaseFirst = resolve))
    vi.mocked(compileSfcToComponent)
      .mockImplementationOnce(async () => {
        await firstGate
        return { component: makeComp('OLD-COMP'), styles: [] }
      })
      .mockImplementationOnce(async () => ({ component: makeComp('NEW-COMP'), styles: [] }))

    const wrapper = mount(VueSfcRenderer, {
      props: { source: { raw: 'OLD_RAW' }, demoId: 'race-demo' },
    })
    await flushPromises()
    expect(vi.mocked(compileSfcToComponent)).toHaveBeenCalledTimes(1)

    // 旧编译仍在飞行时切换源码
    await wrapper.setProps({ source: { raw: 'NEW_RAW' } })
    await rafTick()
    await flushPromises()

    // 新源码编译完成并渲染
    expect(wrapper.text()).toContain('NEW-COMP')

    // 释放旧编译：其结果不得覆盖新源码的渲染
    releaseFirst()
    await flushPromises()
    expect(wrapper.text()).toContain('NEW-COMP')
    expect(wrapper.text()).not.toContain('OLD-COMP')

    wrapper.unmount()
  })

  it('沙箱 v-chart 懒注册瞬时失败后，同一实例 refresh 可重试恢复', async () => {
    vi.mocked(compileSfcToComponent).mockResolvedValue({
      component: makeComp('RETRY-OK'),
      styles: [],
    })

    // 第一次编译：注册失败 → 错误可见（非静默）
    ;(globalThis as { __REGISTER_FAIL__?: boolean }).__REGISTER_FAIL__ = true
    const wrapper = mount(VueSfcRenderer, { props: { source: { raw: 'R1' }, demoId: 'd1' } })
    await flushPromises()
    expect(wrapper.text()).toContain('组件渲染失败')
    expect(wrapper.emitted('error')?.flat()).toContain('模拟沙箱 v-chart 注册失败')

    // 故障恢复后 refresh：必须真正重试并成功渲染（而非命中被缓存的 rejected promise）
    delete (globalThis as { __REGISTER_FAIL__?: boolean }).__REGISTER_FAIL__
    ;(wrapper.vm as unknown as { refresh: () => void }).refresh()
    await rafTick()
    await flushPromises()
    expect(wrapper.text()).toContain('RETRY-OK')
    wrapper.unmount()
  })
})
