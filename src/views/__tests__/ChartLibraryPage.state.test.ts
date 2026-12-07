import { beforeEach, describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import ChartLibraryPage from '../ChartLibraryPage.vue'
import { getChartExamples, getChartCategories } from '@/api/chart-examples'

// 列表 ↔ 详情往返的状态保持回归（keep-alive 下组件常驻，见评审修复）。
// 独立成文件：与前序用例同文件运行时 unmount 阶段有跨用例的清理泄漏，
// 与被测行为无关，但会污染断言。

vi.mock('@/api/chart-examples', () => ({
  getChartExamples: vi.fn(),
  getChartCategories: vi.fn(),
}))

beforeEach(() => {
  window.history.replaceState(null, '', '/charts/webgl')
  vi.mocked(getChartExamples).mockReset()
  vi.mocked(getChartCategories).mockReset()
  vi.mocked(getChartExamples).mockImplementation(async (query) => {
    const page = query.page ?? 1
    const limit = query.limit ?? 24
    return {
      data: [],
      pagination: { page, limit, total: 0, totalPages: 0 },
    }
  })
  vi.mocked(getChartCategories).mockResolvedValue({
    data: [{ category: '数据可视化应用', count: 5 }],
  })
})

describe('ChartLibraryPage 列表 ↔ 详情状态保持', () => {
  // keep-alive 下列表组件在详情路由期间仍存活：它的 route 驱动 watch 不得越权
  // 改写详情 URL / 复位筛选。曾把用户带进详情后抹掉 history.state 并清掉「只看已验证」。
  it('进入详情路由：不改写 URL、不清掉 verified 与 group；返回后两者仍在', async () => {
    // 组件初始状态直接读 window.location（memory router 不写真实地址栏），
    // 先 replaceState 铺好列表 URL 再挂载
    window.history.replaceState(null, '', '/charts/webgl?verified=1&group=scene')
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/charts/:library', name: 'ChartLibrary', component: ChartLibraryPage },
        {
          path: '/charts/webgl/:id',
          name: 'ChartExampleDetailWebGL',
          component: { template: '<div />' },
        },
      ],
    })
    await router.push('/charts/webgl')
    await router.isReady()
    const wrapper = mount(ChartLibraryPage, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.find('.trust-filter__toggle.is-active').exists()).toBe(true)
    const firstCall = vi.mocked(getChartExamples).mock.calls.at(-1)?.[0]
    expect(firstCall?.verifiedOnly).toBe(true)
    expect(firstCall?.categories).toEqual(expect.arrayContaining(['数据可视化应用']))

    const replaceSpy = vi.spyOn(window.history, 'replaceState')
    await router.push('/charts/webgl/1-刷底色')
    await flushPromises()
    // 详情路由期间：列表页不得写 URL（旧实现在这里把 verified=1 从地址栏抹掉，
    // 并用 replaceState(null) 清掉历史状态，返回按钮因此失灵）
    expect(replaceSpy).not.toHaveBeenCalled()

    await router.back()
    await flushPromises()
    expect(window.location.search).toContain('verified=1')
    expect(window.location.search).toContain('group=scene')
    expect(wrapper.find('.trust-filter__toggle.is-active').exists()).toBe(true)
    const backCall = vi.mocked(getChartExamples).mock.calls.at(-1)?.[0]
    expect(backCall?.verifiedOnly).toBe(true)
    expect(backCall?.categories).toEqual(expect.arrayContaining(['数据可视化应用']))

    replaceSpy.mockRestore()
    wrapper.unmount()
    window.history.replaceState(null, '', '/charts/webgl')
  })
})
