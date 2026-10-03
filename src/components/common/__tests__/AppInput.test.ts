import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import AppInput from '../AppInput.vue'

describe('AppInput（基于 el-input 的封装契约）', () => {
  it('渲染真实 <input> 且 v-model 双向生效（防止退化回未注册的死标签）', async () => {
    const wrapper = mount({
      components: { AppInput },
      data: () => ({ value: 'abc' }),
      template: `<AppInput v-model="value" type="search" placeholder="搜索..." />`,
    })
    const input = wrapper.find('input')
    expect(input.exists()).toBe(true)
    expect(input.element.tagName).toBe('INPUT')
    expect((input.element as HTMLInputElement).type).toBe('search')
    await input.setValue('hello')
    expect(wrapper.vm.value).toBe('hello')
  })

  it('传入 rows 渲染为 textarea（等价 type="textarea"）', () => {
    const wrapper = mount({
      components: { AppInput },
      data: () => ({ value: '' }),
      template: `<AppInput v-model="value" rows="8" placeholder="请输入" />`,
    })
    const textarea = wrapper.find('textarea')
    expect(textarea.exists()).toBe(true)
    expect(wrapper.find('input').exists()).toBe(false)
  })

  it('defineExpose 的 focus() 聚焦内部输入框', async () => {
    const wrapper = mount(AppInput, {
      attrs: { placeholder: '搜索...' },
      attachTo: document.body,
    })
    // el-input 的 focus() 内部先 await nextTick 再聚焦，用 waitFor 容忍该时序
    wrapper.vm.focus()
    await vi.waitFor(() => {
      expect((document.activeElement as HTMLElement)?.tagName).toBe('INPUT')
    })
    wrapper.unmount()
  })
})
