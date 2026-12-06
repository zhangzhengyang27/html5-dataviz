import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import AppHeader from '../AppHeader.vue'

/** 导航结构契约：三个 3D 库并列为顶级导航项（没有"图表库"下拉），高亮互斥。 */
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

/** 顶部导航里指向图表库的链接（/charts/:library） */
function libraryLinks(wrapper: ReturnType<typeof mount>) {
  return wrapper
    .findAll('a.app-header__link')
    .filter((a) => (a.attributes('href') ?? '').startsWith('/charts/'))
}

function activeLinks(wrapper: ReturnType<typeof mount>) {
  return wrapper
    .findAll('a.app-header__link--active')
    .map((a) => a.attributes('href'))
}

describe('AppHeader 导航结构', () => {
  it('三个 3D 库都是顶级导航链接，没有"图表库"下拉', async () => {
    const router = makeRouter()
    await router.isReady()
    const wrapper = mount(AppHeader, { global: { plugins: [router] } })
    expect(wrapper.find('.app-header__lib-dropdown').exists()).toBe(false)
    expect(wrapper.find('.app-header__lib-trigger').exists()).toBe(false)
    expect(libraryLinks(wrapper).map((a) => a.attributes('href'))).toEqual([
      '/charts/three',
      '/charts/webgl',
      '/charts/cesium',
    ])
  })

  it('高亮互斥：同一时刻只有一个导航项高亮', async () => {
    const router = makeRouter('/charts/three/machineRoom')
    await router.isReady()
    const wrapper = mount(AppHeader, { global: { plugins: [router] } })
    expect(activeLinks(wrapper)).toEqual(['/charts/three'])

    await router.push('/charts/webgl/1-刷底色')
    await wrapper.vm.$nextTick()
    expect(activeLinks(wrapper)).toEqual(['/charts/webgl'])
  })
})
