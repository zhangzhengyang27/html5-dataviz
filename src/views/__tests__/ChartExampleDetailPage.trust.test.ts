import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { resolveLocalExample } from '@/composables/useLocalExample'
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
  default: {
    name: 'EmptyState',
    props: ['type', 'title', 'description', 'descriptionHtml'],
    template: '<div class="empty-stub">{{ descriptionHtml || description || title }}</div>',
  },
}))
// 源码弹窗不 mock：手写 .vue mock 会被 Vue 探查模块命名空间属性（__isTeleport 等）炸掉；
// 真实组件在 happy-dom 下可正常挂载（Shiki 同理），sourceOpen 用隐藏类断言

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
  resolveLocalExample: vi.fn(async (_library: string, id: string) => {
    // 未找到用例：含“<”的 id 视为不存在（正常 id 不会带尖括号）
    if (id.includes('<')) return null
    return {
      component: { name: 'StubExample', template: '<div class="stub-example" />' },
      source: '<template><div /></template>',
      path: `/src/chart-examples/cesium/${id}.vue`,
      example: { id, title: id, description: '', category: '', tags: [], loaderKind: 'local' },
    }
  }),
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

  it('点工具条「源码」：面板先收起（capture 外点关闭），源码弹窗打开', async () => {
    const wrapper = await openDetail(RECORD.id)
    await wrapper.find('button.immersive-trust-toggle').trigger('click')
    expect(wrapper.find('.immersive-trust-panel').exists()).toBe(true)

    // 工具条按钮带 @click.stop，冒泡到不了 document；capture 阶段的 closeTrust 仍要收起面板
    await wrapper.find('.tb button.tb__btn[title="查看源码"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('.immersive-trust-panel').exists()).toBe(false)
    // sourceOpen=true 的证据：整组徽章隐藏（弹窗打开期间不浮在遮罩上）
    expect(wrapper.find('.immersive-trust.immersive-trust--hidden').exists()).toBe(true)
  })

  it('没有可信记录时不渲染可点的徽章', async () => {
    const wrapper = await openDetail('not-audited')
    expect(wrapper.find('.detail-page').exists(), '示例本身应正常渲染').toBe(true)
    expect(wrapper.find('button.immersive-trust-toggle').exists()).toBe(false)
    expect(wrapper.find('.immersive-trust').exists()).toBe(false)
  })

  it('未找到示例：URL 片段转义后才进 descriptionHtml（防 v-html 注入）', async () => {
    const wrapper = await openDetail(encodeURIComponent('<b>PROBE</b>'))
    const stub = wrapper.findComponent({ name: 'EmptyState' })
    expect(stub.exists(), '未找到示例应渲染 EmptyState').toBe(true)
    expect(stub.props('title')).toBe('未找到示例')
    const html = stub.props('descriptionHtml') as string
    expect(html).toContain('&lt;b&gt;PROBE&lt;/b&gt;')
    expect(html).not.toContain('<b>PROBE</b>')
  })

  it('快速切换示例：慢的旧请求不覆盖新示例（last-request-wins）', async () => {
    let resolveSlow!: (value: unknown) => void
    const slow = new Promise((resolve) => {
      resolveSlow = resolve
    })
    const makeExample = (id: string, title: string) => ({
      component: { name: 'StubExample', template: '<div class="stub-example" />' },
      source: '<template><div /></template>',
      path: `/src/chart-examples/cesium/${id}.vue`,
      example: {
        id,
        title,
        description: '',
        category: '',
        tags: [],
        loaderKind: 'local',
        library: 'cesium',
        sortOrder: 0,
        status: 'published',
        requiresGl: false,
        requiresMap: false,
        thumbnail: null,
        createdAt: '',
        updatedAt: '',
      },
    })
    vi.mocked(resolveLocalExample)
      .mockImplementationOnce(() => slow as Promise<never>)
      .mockImplementationOnce(async (_library: string, id: string) => makeExample(id, `新示例 ${id}`))

    const { wrapper, router, pushSpy } = await mountPageAt('/charts/cesium/slow-a', { attachTo: document.body })
    await flushPromises()
    // 旧请求仍在途，页面处于加载态
    expect(wrapper.find('.detail-page').exists()).toBe(false)

    // mountPageAt 的 push 是 spy（只记录不导航）；本用例需要真实导航，先恢复
    pushSpy.mockRestore()
    await router.push('/charts/cesium/fast-b')
    await flushPromises()
    // 沉浸态不渲染标题，加载结果体现在 document.title 上
    expect(wrapper.find('.detail-page').exists()).toBe(true)
    expect(document.title).toBe('新示例 fast-b - DevCanvas Dataviz')

    // 旧请求此刻才返回：不得覆盖新示例，也不得改标题
    resolveSlow(makeExample('slow-a', '慢的旧示例'))
    await flushPromises()
    expect(wrapper.find('.detail-page').exists()).toBe(true)
    expect(document.title).toBe('新示例 fast-b - DevCanvas Dataviz')
  })
})
