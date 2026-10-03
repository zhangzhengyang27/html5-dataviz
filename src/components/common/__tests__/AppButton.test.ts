import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import AppButton from '../AppButton.vue'

describe('AppButton（基于 el-button 的封装契约）', () => {
  it('渲染真实 <button> 元素（防止退化回未注册的死标签）', () => {
    const wrapper = mount(AppButton, { slots: { default: '保存' } })
    const button = wrapper.find('button')
    expect(button.exists()).toBe(true)
    expect(button.classes()).toContain('app-btn')
    expect(button.classes()).toContain('el-button')
    expect(button.text()).toBe('保存')
    // 原生按钮语义：不参与表单提交
    expect(button.attributes('type')).toBe('button')
  })

  it('variant 与 size 生效：primary 变体类 + el-button 尺寸类同时存在', () => {
    const wrapper = mount(AppButton, {
      props: { variant: 'primary' },
      attrs: { size: 'small' },
      slots: { default: '提交' },
    })
    expect(wrapper.find('button').classes()).toContain('app-btn--primary')
    expect(wrapper.find('button').classes()).toContain('el-button--small')
  })

  it('click 事件透传（attrs 落到原生按钮上）', async () => {
    const wrapper = mount(AppButton, { slots: { default: '点我' } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })
})
