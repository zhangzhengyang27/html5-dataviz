import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from '@/router/routes'

// three/webgl 详情页走沉浸式（整页示例，无顶部导航）：显式路由记录先于通用记录命中，
// meta.hideHeader 驱动 App.vue 卸载 AppHeader（与大屏详情同机制）。
// echarts/antv 详情必须仍走通用记录，保持现状（面包屑+标题+按钮组）。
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

  it('echarts/antv 详情仍走通用记录（不 hideHeader）', async () => {
    const echarts = await resolveAt('/charts/echarts/area-simple')
    expect(echarts.name).toBe('ChartExampleDetail')
    expect(echarts.meta.hideHeader).toBeFalsy()

    const antv = await resolveAt('/charts/antv/demo-pie')
    expect(antv.name).toBe('ChartExampleDetail')
    expect(antv.meta.hideHeader).toBeFalsy()
  })
})
