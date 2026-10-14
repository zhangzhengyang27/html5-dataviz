import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { routes } from '@/router/routes'
import { GITHUB_REPO_BASE } from '@/config/siteLinks'

// three/webgl 详情沉浸态：整页即示例——无页头（面包屑/标题/按钮组）、
// 右下角「查看代码」直链 GitHub 源文件（本地 SFC 精确路径）、左上角悬浮返回。
// echarts 详情（非沉浸）：2026-10-14 UI 精简后按钮组与「实时预览」标签条已移除，
// 沉浸控件仍不渲染。

vi.mock('@/components/common/AppIcon.vue', () => ({
  default: { name: 'AppIcon', template: '<i />' },
}))
vi.mock('@/components/common/AppButton.vue', () => ({
  default: {
    name: 'AppButton',
    template: '<button @click="$emit(\'click\')"><slot /></button>',
    emits: ['click'],
  },
}))
vi.mock('@/components/chart-examples/ChartExampleRenderer.vue', () => ({
  default: { name: 'ChartExampleRenderer', template: '<div class="renderer-stub" />' },
}))
vi.mock('@/components/layout/EmptyState.vue', () => ({
  default: { name: 'EmptyState', template: '<div class="empty-stub" />' },
}))

// 本地示例解析抽在 useLocalExample（纯 TS 模块）：mock 它即可注入轻量 stub 组件
// 与固定仓库路径，避免测试拉起 three.js 全家桶（.vue 模块的 vi.mock 有命名空间
// 代理陷阱，纯 TS 模块无此问题）
const MACHINE_ROOM_STUB_PATH = '/src/chart-examples/three/threejs-lesson/02-machineroom/machineRoom.vue'
vi.mock('@/composables/useLocalExample', () => ({
  resolveLocalExample: vi.fn(async (library: string) =>
    library === 'three'
      ? {
          component: { name: 'MachineRoomStub', template: '<div class="stub-example" />' },
          source: '<template><div /></template>',
          path: MACHINE_ROOM_STUB_PATH,
          example: {
            id: 'machineRoom',
            title: '机房监控',
            description: '',
            category: '教学',
            tags: [],
            loaderKind: 'local',
            componentCode: '',
          },
        }
      : null
  ),
}))
vi.mock('@/api/chart-examples', () => ({
  getChartExample: vi.fn().mockResolvedValue({
    id: 'demo-pie',
    library: 'echarts',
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

async function buildRouterAt(path: string): Promise<Router> {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()
  return router
}

// 经 <router-view/> 挂载（而非直挂页面组件）：显式路由记录的 props 函数
// 才会真正注入 library，完整覆盖真实导航路径
async function mountPageAt(path: string) {
  const router = await buildRouterAt(path)
  const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)
  const wrapper = mount({ template: '<router-view />' }, { global: { plugins: [router] } })
  await vi.dynamicImportSettled()
  await new Promise((r) => setTimeout(r, 0))
  return { wrapper, router, pushSpy }
}

describe('ChartExampleDetailPage 沉浸态（three）', () => {
  it('整页即示例：无页头按钮组，右下角「查看代码」直链 GitHub 源文件，左上角悬浮返回', async () => {
    const { wrapper, router, pushSpy } = await mountPageAt('/charts/three/machineRoom')

    expect(wrapper.find('.detail-header').exists(), '沉浸态不得渲染页头').toBe(false)
    expect(wrapper.find('.title-actions').exists(), '沉浸态不得渲染下载/刷新/全屏按钮组').toBe(false)
    expect(wrapper.find('.chart-panel__head').exists(), '沉浸态不得渲染「实时预览」标签条').toBe(false)

    const codeLink = wrapper.find('a.immersive-code')
    expect(codeLink.exists(), '右下角应渲染「查看代码」链接').toBe(true)
    expect(codeLink.text()).toContain('查看代码')
    expect(codeLink.attributes('href')).toBe(`${GITHUB_REPO_BASE}/blob/main${MACHINE_ROOM_STUB_PATH}`)
    expect(codeLink.attributes('target')).toBe('_blank')

    const backButton = wrapper.find('button.immersive-back')
    expect(backButton.exists(), '左上角应渲染悬浮返回钮').toBe(true)
    await backButton.trigger('click')
    const target = pushSpy.mock.calls.at(-1)?.[0]
    expect(router.resolve(target!).name).toBe('ChartLibrary')
    expect(router.resolve(target!).path).toBe('/charts/three')
  })
})

describe('ChartExampleDetailPage 现状保持（echarts）', () => {
  it('非沉浸库：按钮组与「实时预览」标签条已移除，沉浸控件不渲染', async () => {
    const { wrapper } = await mountPageAt('/charts/echarts/demo-pie')

    expect(wrapper.find('.detail-header').exists()).toBe(true)
    // 2026-10-14 UI 精简：四按钮组与「实时预览」标签条从非沉浸详情页移除
    expect(wrapper.find('.title-actions').exists(), '按钮组应已移除').toBe(false)
    expect(wrapper.find('.chart-panel__head').exists(), '「实时预览」标签条应已移除').toBe(false)
    expect(wrapper.find('a.immersive-code').exists()).toBe(false)
    expect(wrapper.find('button.immersive-back').exists()).toBe(false)
  })
})
