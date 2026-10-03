import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import ChartExampleRenderer from '../ChartExampleRenderer.vue'
import type { ChartExample } from '@/types/chart-examples'
import * as echarts from 'echarts'

vi.mock('echarts', () => ({
  init: vi.fn(() => ({
    setOption: vi.fn(),
    dispose: vi.fn(),
    resize: vi.fn(),
    on: vi.fn(),
  })),
  registerMap: vi.fn(),
  registerTransform: vi.fn(),
}))
// 模拟真实 g2plot 普通对象语义：未知 plotClass 取到 undefined（vitest 对未在工厂中
// 声明的导出会抛专用错误，走不到产品的静默分支，故必须显式声明 undefined）
vi.mock('@antv/g2plot', () => ({ NoSuchPlotType: undefined }))
// 渲染器仅在 usesSfc 时渲染子组件；option 链路用不到，stub 掉其重量级依赖
vi.mock('../VueSfcRenderer.vue', () => ({ default: { name: 'VsfStub', render: () => null } }))

function makeExample(partial: Partial<ChartExample>): ChartExample {
  return {
    id: 'x',
    library: 'echarts',
    title: 'x',
    category: 'c',
    loaderKind: 'option',
    tags: [],
    sortOrder: 0,
    status: 'published',
    requiresGl: false,
    requiresMap: false,
    createdAt: '',
    updatedAt: '',
    ...partial,
  }
}

describe('ChartExampleRenderer 渲染竞态与错误可见性', () => {
  beforeEach(() => {
    vi.mocked(echarts.init).mockClear()
    vi.unstubAllGlobals()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('上一示例渲染在飞时切换示例：旧渲染不得 init/setOption，新示例胜出', async () => {
    // example A 需要 fetch 地图（用可控制的挂起 fetch 模拟在飞渲染）
    let releaseFetch!: () => void
    const fetchGate = new Promise<void>((resolve) => (releaseFetch = resolve))
    vi.stubGlobal(
      'fetch',
      vi.fn(() => fetchGate.then(() => ({ ok: true, json: async () => ({ features: [] }) })))
    )

    const optionA = { series: [{ name: 'OPT-A' }] }
    const optionB = { series: [{ name: 'OPT-B' }] }
    const exampleA = makeExample({ id: 'race-a', requiresMap: true, optionCode: `option = ${JSON.stringify(optionA)}` })
    const exampleB = makeExample({ id: 'race-b', optionCode: `option = ${JSON.stringify(optionB)}` })

    const wrapper = mount(ChartExampleRenderer, { props: { example: exampleA } })
    await flushPromises()
    // A 仍在等待地图 GeoJSON，尚未 init
    expect(echarts.init).not.toHaveBeenCalled()

    // 在飞时切换到 B：B 应完成渲染
    await wrapper.setProps({ example: exampleB })
    await flushPromises()
    expect(echarts.init).toHaveBeenCalledTimes(1)
    const chartB = vi.mocked(echarts.init).mock.results[0].value as unknown as {
      setOption: ReturnType<typeof vi.fn>
    }
    expect(chartB.setOption).toHaveBeenCalledWith(optionB, true)

    // 释放 A 的挂起 fetch：A 的续体必须自弃（不得再 init、不得覆盖 B 的 option）
    releaseFetch()
    await flushPromises()
    expect(echarts.init).toHaveBeenCalledTimes(1)
    expect(chartB.setOption).toHaveBeenLastCalledWith(optionB, true)
    expect(wrapper.text()).not.toContain('渲染失败')

    wrapper.unmount()
  })

  it('antv-config 的 plotClass 无法解析时必须报错，不得静默空白', async () => {
    const example = makeExample({
      id: 'antv-broken',
      library: 'antv',
      loaderKind: 'antv-config',
      optionCode: `{ plotClass: 'NoSuchPlotType', options: { x: 1 } }`,
    })
    const wrapper = mount(ChartExampleRenderer, { props: { example } })
    await flushPromises()

    expect(wrapper.text()).toContain('NoSuchPlotType')
    wrapper.unmount()
  })
})
