import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { routes } from '@/router/routes'

// three/webgl/cesium 详情沉浸态：整页即示例——无页头（面包屑/标题/按钮组）、
// 右下角工具条只保留截图/源码、左上角悬浮返回。
// 2026-12-06 echarts/antv 示例下架后，详情页只剩沉浸态一种形态。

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
    expect(wrapper.find('.detail-actions').exists(), '沉浸态不得渲染下载/刷新/全屏按钮组').toBe(false)
    expect(wrapper.find('.chart-panel__head').exists(), '沉浸态不得渲染「实时预览」标签条').toBe(false)

    // 沉浸态工具条：截图 + 源码，不再依赖占位 GitHub 仓库
    const toolbar = wrapper.find('.tb--immersive')
    expect(toolbar.exists(), '右下角应渲染沉浸态工具条').toBe(true)
    const buttons = toolbar.findAll('.tb__btn')
    expect(buttons).toHaveLength(2)
    expect(buttons[0].attributes('title')).toContain('导出当前画面')
    expect(buttons[1].attributes('title')).toContain('查看源码')

    const backButton = wrapper.find('button.immersive-back')
    expect(backButton.exists(), '左上角应渲染悬浮返回钮').toBe(true)
    await backButton.trigger('click')
    const target = pushSpy.mock.calls.at(-1)?.[0]
    expect(router.resolve(target!).name).toBe('ChartLibrary')
    expect(router.resolve(target!).path).toBe('/charts/three')
  })
})
