import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from '@/router/routes'

// three/webgl/cesium 详情页走沉浸式（整页示例，无顶部导航）：显式路由记录命中，
// meta.hideHeader 驱动 App.vue 卸载 AppHeader（与大屏详情同机制）。
// 2026-12-06 echarts/antv 示例下架后不再有通用的 /charts/:library/:id 记录：
// 已下架库的详情地址落入 NotFound，/charts 默认进入 three 库。
async function resolveAt(path: string) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()
  return router.currentRoute.value
}

describe('图表库详情路由 hideHeader', () => {
  it('three/webgl 详情命中沉浸记录（hideHeader: true，props 注入库名）', async () => {
    const three = await resolveAt('/charts/three/machineRoom')
    expect(three.name).toBe('ChartExampleDetailThree')
    expect(three.meta.hideHeader).toBe(true)
    // 静态段路径没有 :library 参数，props 函数必须显式注入库名
    const threeProps = (three.matched[0]!.props as { default: (r: unknown) => unknown }).default
    expect(threeProps({ params: { id: 'machineRoom' } })).toEqual({
      library: 'three',
      id: 'machineRoom',
    })

    const webgl = await resolveAt('/charts/webgl/1-刷底色')
    expect(webgl.name).toBe('ChartExampleDetailWebGL')
    expect(webgl.meta.hideHeader).toBe(true)
  })

  it('已下架库的详情地址落入 NotFound', async () => {
    for (const path of ['/charts/echarts/area-simple', '/charts/antv/demo-pie']) {
      const hit = await resolveAt(path)
      expect(hit.name, path).toBe('NotFound')
    }
  })

  it('/charts 默认进入 three 库', async () => {
    const hit = await resolveAt('/charts')
    expect(hit.name).toBe('ChartLibrary')
    expect(hit.path).toBe('/charts/three')
    expect(hit.params.library).toBe('three')
  })
})
