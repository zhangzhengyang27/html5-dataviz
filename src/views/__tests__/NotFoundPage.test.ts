import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import NotFoundPage from '../NotFoundPage.vue'

const pushMock = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}))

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

describe('NotFoundPage', () => {
  it('第一个 CTA 跳转新站首页路径 /', async () => {
    const wrapper = mount(NotFoundPage)
    const buttons = wrapper.findAll('button')
    await buttons[0]!.trigger('click')
    expect(pushMock).toHaveBeenCalledWith('/')
  })

  it('第二个 CTA 跳转新站图表库 /charts/echarts', async () => {
    const wrapper = mount(NotFoundPage)
    const buttons = wrapper.findAll('button')
    await buttons[1]!.trigger('click')
    expect(pushMock).toHaveBeenCalledWith('/charts/echarts')
  })
})
