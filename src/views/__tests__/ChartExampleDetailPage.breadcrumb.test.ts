import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

const pushMock = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { library: 'antv', id: 'demo-pie' }, path: '/charts/antv/demo-pie' }),
  useRouter: () => ({ push: pushMock }),
}))

vi.mock('@/api/chart-examples', () => ({
  getChartExample: vi.fn().mockResolvedValue({
    id: 'demo-pie',
    library: 'antv',
    title: '示例饼图',
    category: '基础',
    tags: [],
    loaderKind: 'component',
    componentCode: '<template><div /></template>',
    sortOrder: 1,
    status: 'published',
    requiresGl: false,
    requiresMap: false,
  }),
}))

vi.mock('@/components/chart-examples/ChartExampleRenderer.vue', () => ({
  default: { name: 'ChartExampleRenderer', template: '<div class="renderer-stub" />' },
}))
vi.mock('@/components/examples/SourcePane.vue', () => ({
  default: { name: 'SourcePane', template: '<div class="source-stub" />' },
}))
vi.mock('@/utils/echarts-setup', () => ({}))

import ChartExampleDetailPage from '../ChartExampleDetailPage.vue'

describe('ChartExampleDetailPage 面包屑', () => {
  it('中间项跟随当前 library（antv 详情不硬编码跳 echarts）', async () => {
    const wrapper = mount(ChartExampleDetailPage, {
      global: {
        stubs: {
          'el-breadcrumb': { template: '<nav class="crumbs"><slot /></nav>' },
          'el-breadcrumb-item': {
            template: '<span class="crumb" :data-to="JSON.stringify(to)"><slot /></span>',
            props: ['to'],
          },
          AppIcon: true,
        },
      },
    })
    await vi.dynamicImportSettled()
    await new Promise((r) => setTimeout(r, 0))
    const crumbs = wrapper.findAll('.crumb')
    expect(crumbs.length).toBeGreaterThanOrEqual(2)
    const secondTo = JSON.parse(crumbs[1]!.attributes('data-to') ?? '{}')
    expect(secondTo?.params?.library).toBe('antv')
  })
})
