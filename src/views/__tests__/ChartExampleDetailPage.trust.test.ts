import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import type { TrustRecord } from '@/types/trust'
import { mountPageAt } from './support/mountChartDetailPage'

// 沉浸页可信信息：右上角徽章可点击展开面板（内容为 TrustPanel），
// 再次点击 / Esc / 点击面板之外的区域都会关闭；没有可信记录时不渲染可点的徽章。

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
vi.mock('@/components/layout/EmptyState.vue', () => ({
  default: { name: 'EmptyState', template: '<div class="empty-stub" />' },
}))

const RECORD: TrustRecord = {
  library: 'cesium',
  id: 'autoRotate',
  title: '地球自转',
  verifiedAt: '2026-12-06',
  verifiedBy: 'automated',
  runtimeStatus: 'ok',
  libVersion: '1.142.0',
  license: 'Apache-2.0',
  notes: '示例备注',
}

vi.mock('@/composables/useLocalExample', () => ({
  resolveLocalExample: vi.fn(async (_library: string, id: string) => ({
    component: { name: 'StubExample', template: '<div class="stub-example" />' },
    source: '<template><div /></template>',
    path: `/src/chart-examples/cesium/${id}.vue`,
    example: { id, title: id, description: '', category: '', tags: [], loaderKind: 'local' },
  })),
}))

// 可信数据用 mock：面板行为只取决于「有没有记录」，不应绑定具体哪些 id 进了审计集
vi.mock('@/data/trust', () => ({
  getTrust: vi.fn((_library: string, id: string) => (id === RECORD.id ? RECORD : undefined)),
}))

// 页面会往 document 挂 click / keydown 监听，逐个卸载避免用例间串扰
const mounted: Array<{ unmount: () => void }> = []
afterEach(() => {
  while (mounted.length) mounted.pop()!.unmount()
})

async function openDetail(id: string) {
  // 挂到 body：Esc 关闭后要断言焦点回到了徽章
  const { wrapper } = await mountPageAt(`/charts/cesium/${id}`, { attachTo: document.body })
  mounted.push(wrapper)
  await flushPromises()
  return wrapper
}

describe('沉浸页可信面板', () => {
  it('有可信记录时徽章可点：点击展开面板，再点收起', async () => {
    const wrapper = await openDetail(RECORD.id)
    const toggle = wrapper.find('button.immersive-trust-toggle')
    expect(toggle.exists(), '有可信记录时徽章应是按钮').toBe(true)
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('.immersive-trust-panel').exists()).toBe(false)

    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    const panel = wrapper.find('.immersive-trust-panel')
    expect(panel.exists()).toBe(true)
    expect(panel.text()).toContain('可信信息')
    expect(panel.text()).toContain(RECORD.libVersion)
    expect(panel.find('.trust-panel__report').exists(), '面板应保留「报告失效」入口').toBe(true)

    await toggle.trigger('click')
    expect(wrapper.find('.immersive-trust-panel').exists()).toBe(false)
    expect(toggle.attributes('aria-expanded')).toBe('false')
  })

  it('按 Esc 关闭面板，焦点回到徽章', async () => {
    const wrapper = await openDetail(RECORD.id)
    const toggle = wrapper.find('button.immersive-trust-toggle')
    await toggle.trigger('click')
    expect(wrapper.find('.immersive-trust-panel').exists()).toBe(true)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(wrapper.find('.immersive-trust-panel').exists()).toBe(false)
    expect(document.activeElement).toBe(toggle.element)
  })

  it('点击徽章与面板之外的区域关闭面板', async () => {
    const wrapper = await openDetail(RECORD.id)
    await wrapper.find('button.immersive-trust-toggle').trigger('click')
    expect(wrapper.find('.immersive-trust-panel').exists()).toBe(true)

    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flushPromises()
    expect(wrapper.find('.immersive-trust-panel').exists()).toBe(false)
  })

  it('没有可信记录时不渲染可点的徽章', async () => {
    const wrapper = await openDetail('not-audited')
    expect(wrapper.find('.detail-page').exists(), '示例本身应正常渲染').toBe(true)
    expect(wrapper.find('button.immersive-trust-toggle').exists()).toBe(false)
    expect(wrapper.find('.immersive-trust').exists()).toBe(false)
  })
})
