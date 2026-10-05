import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import AppHeader from '../AppHeader.vue'

/** 导航结构契约：Three.js 是顶级导航项、不进"图表库"下拉，两者高亮互斥。 */
function makeRouter(initialPath = '/') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/charts/:library?', component: { template: '<div />' } },
      { path: '/charts/:library/:id', component: { template: '<div />' } },
      { path: '/bigscreen', component: { template: '<div />' } },
    ],
  })
  router.push(initialPath)
  return router
}

describe('AppHeader 导航结构', () => {
  it('"图表库"下拉只含 2D 图表库（echarts/antv），Three.js 不在其中', async () => {
    const router = makeRouter()
    await router.isReady()
    const wrapper = mount(AppHeader, { global: { plugins: [router] } })
    await wrapper.find('.app-header__lib-trigger').trigger('click')
    const items = wrapper.findAll('.app-header__lib-item').map((i) => i.text())
    expect(items.some((t) => t.includes('ECharts'))).toBe(true)
    expect(items.some((t) => t.includes('AntV'))).toBe(true)
    expect(items.some((t) => t.includes('Three.js'))).toBe(false)
  })

  it('Three.js 渲染为顶级导航链接，指向 /charts/three', () => {
    const router = makeRouter()
    const wrapper = mount(AppHeader, { global: { plugins: [router] } })
    const link = wrapper.findAll('a.app-header__link').find((a) => a.text().includes('Three.js'))
    expect(link).toBeDefined()
    expect(link!.attributes('href')).toBe('/charts/three')
  })

  it('高亮互斥：/charts/three 下 Three.js 亮、"图表库"不亮；/charts/echarts 反之', async () => {
    const router = makeRouter('/charts/three/machineRoom')
    await router.isReady()
    const wrapper = mount(AppHeader, { global: { plugins: [router] } })
    const threeLink = wrapper.findAll('a.app-header__link').find((a) => a.text().includes('Three.js'))!
    const trigger = wrapper.find('.app-header__lib-trigger')
    expect(threeLink.classes()).toContain('app-header__link--active')
    expect(trigger.classes()).not.toContain('app-header__link--active')

    await router.push('/charts/echarts/area-simple')
    await wrapper.vm.$nextTick()
    expect(trigger.classes()).toContain('app-header__link--active')
    expect(threeLink.classes()).not.toContain('app-header__link--active')
  })
})
