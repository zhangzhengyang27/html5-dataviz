import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import ChartLibraryPage from '../ChartLibraryPage.vue'
import Pagination from '@/components/layout/Pagination.vue'
import { getChartExamples, getChartCategories } from '@/api/chart-examples'

vi.mock('@/api/chart-examples', () => ({
  getChartExamples: vi.fn(),
  getChartCategories: vi.fn(),
}))

const TOTAL = 60

function makeExamples(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    id: `echarts-${i + 1}`,
    library: 'echarts',
    title: `示例${i + 1}`,
    category: '柱状图',
    loaderKind: 'local',
    tags: [],
    sortOrder: i,
    status: 'published',
    requiresGl: false,
    requiresMap: false,
    createdAt: '',
    updatedAt: '',
  }))
}

async function mountPage(library = 'echarts') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/charts/:library', name: 'ChartLibrary', component: ChartLibraryPage },
      // 列表卡片现在是整项 RouterLink，测试路由必须能解析详情目标
      {
        path: '/charts/:library/:id',
        name: 'ChartExampleDetail',
        component: { template: '<div />' },
      },
      // three/webgl/cesium 用沉浸式详情路由名，列表页 RouterLink 需要能解析
      {
        path: '/charts/three/:id',
        name: 'ChartExampleDetailThree',
        component: { template: '<div />' },
      },
      {
        path: '/charts/webgl/:id',
        name: 'ChartExampleDetailWebGL',
        component: { template: '<div />' },
      },
      {
        path: '/charts/cesium/:id',
        name: 'ChartExampleDetailCesium',
        component: { template: '<div />' },
      },
    ],
  })
  await router.push(`/charts/${library}`)
  await router.isReady()
  const wrapper = mount(ChartLibraryPage, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

describe('ChartLibraryPage 分页交互', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/charts/echarts')
    vi.mocked(getChartExamples).mockReset()
    vi.mocked(getChartCategories).mockReset()
    vi.mocked(getChartExamples).mockImplementation(async (query) => {
      const page = query.page ?? 1
      const limit = query.limit ?? 24
      const all = makeExamples(TOTAL)
      const start = (page - 1) * limit
      return {
        data: all.slice(start, start + limit),
        pagination: { page, limit, total: TOTAL, totalPages: Math.ceil(TOTAL / limit) },
      }
    })
    vi.mocked(getChartCategories).mockResolvedValue({
      data: [{ category: '柱状图', count: TOTAL }],
    })
  })

  it('每页条数切换：以新 limit + 第 1 页重新加载（死控件回归）', async () => {
    const wrapper = await mountPage()
    vi.mocked(getChartExamples).mockClear()

    const pagination = wrapper.findComponent(Pagination)
    expect(pagination.props('pageSize')).toBe(24)
    pagination.vm.$emit('update:pageSize', 48)
    await flushPromises()

    const lastCall = vi.mocked(getChartExamples).mock.calls.at(-1)?.[0]
    expect(lastCall).toBeDefined()
    expect(lastCall?.limit).toBe(48)
    expect(lastCall?.page).toBe(1)
    wrapper.unmount()
  })

  it('整张卡片是 RouterLink：标题可点、可 Tab 聚焦、可新标签打开', async () => {
    const wrapper = await mountPage()
    const first = wrapper.find('.chart-item')
    expect(first.element.tagName).toBe('A')
    expect(first.attributes('href')).toContain('/charts/echarts/echarts-')
    expect((first.element as HTMLElement).tabIndex).toBe(0)
    expect(first.find('.chart-item__title').exists()).toBe(true)
    wrapper.unmount()
  })

  it('翻页后 page 写入 URL，可在地址栏看到页码', async () => {
    const wrapper = await mountPage()
    vi.mocked(getChartExamples).mockClear()

    wrapper.findComponent(Pagination).vm.$emit('update:page', 2)
    await flushPromises()

    expect(vi.mocked(getChartExamples).mock.calls.at(-1)?.[0].page).toBe(2)
    expect(window.location.search).toContain('page=2')
    wrapper.unmount()
  })

  it('URL 带 page 进入时按该页加载（刷新/分享恢复页码）', async () => {
    window.history.replaceState(null, '', '/charts/echarts?page=3')
    const wrapper = await mountPage()
    await flushPromises()

    expect(vi.mocked(getChartExamples).mock.calls[0]?.[0].page).toBe(3)
    wrapper.unmount()
  })

  it('three 分区 tab：切到 WebGPU/课程会带 section 并写入 URL', async () => {
    window.history.replaceState(null, '', '/charts/three')
    const wrapper = await mountPage('three')
    const tabs = wrapper.findAll('.chart-library-sections__tab')
    expect(tabs).toHaveLength(4)
    expect(tabs.map((t) => t.find('span').text())).toEqual(['示例', 'WebGPU', '课程', 'XR'])
    expect(tabs.map((t) => t.find('.chart-library-sections__count').text())).toEqual([
      '400',
      '100',
      '105',
      '20',
    ])

    await tabs[1]!.trigger('click')
    await flushPromises()
    expect(vi.mocked(getChartExamples).mock.calls.at(-1)?.[0].section).toBe('webgpu')
    expect(window.location.search).toContain('section=webgpu')

    await tabs[2]!.trigger('click')
    await flushPromises()
    expect(vi.mocked(getChartExamples).mock.calls.at(-1)?.[0].section).toBe('course')
    expect(window.location.search).toContain('section=course')
    wrapper.unmount()
  })

  it('URL 带 group + 不属于该组的 cat 时，按分区全部加载', async () => {
    window.history.replaceState(null, '', '/charts/echarts?group=geo3d&cat=pie')
    const wrapper = await mountPage()
    await flushPromises()

    const last = vi.mocked(getChartExamples).mock.calls.at(-1)?.[0]
    expect(last?.categories).toEqual(expect.arrayContaining(['地图']))
    // cat=pie 不在“地理 3D”里，必须清掉，否则 group 与 cat 交集为空
    expect(last?.category).toBeUndefined()
    expect(wrapper.find('.chart-library-sub-header').exists()).toBe(false)
    wrapper.unmount()
  })

  it('URL 带 group + 组内 cat 时保留分类过滤', async () => {
    window.history.replaceState(null, '', '/charts/echarts?group=geo3d&cat=地图')
    const wrapper = await mountPage()
    await flushPromises()

    const last = vi.mocked(getChartExamples).mock.calls.at(-1)?.[0]
    expect(last?.categories).toEqual(expect.arrayContaining(['地图']))
    expect(last?.category).toBe('地图')
    expect(wrapper.find('.chart-library-sub-header__title').text()).toBe('地图')
    wrapper.unmount()
  })
})
