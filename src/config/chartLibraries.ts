/**
 * 图表库注册表：导航下拉与图表库页共用的单一真源。
 * 新增/下线图表库只改这里（页面与导航自动联动）。
 */
export interface ChartLibraryDef {
  /** 路由参数 /charts/:library 的库 id */
  id: string
  /** 展示名 */
  name: string
  /** 库描述（图表库页头部使用） */
  description: string
  /** 导航栏形态：缺省=收进"图表库"下拉；'standalone'=顶级导航项（不进下拉） */
  nav?: 'dropdown' | 'standalone'
}

export const CHART_LIBRARIES: ChartLibraryDef[] = [
  {
    id: 'echarts',
    name: 'ECharts',
    description: 'Apache ECharts 示例集合，涵盖折线、柱状、饼图、地图、关系图等常见图表类型。',
  },
  {
    id: 'antv',
    name: 'AntV',
    description: 'AntV / G2Plot 示例集合，蚂蚁集团可视化解决方案，语义化语法、开箱即用。',
  },
  {
    id: 'three',
    name: 'Three.js',
    nav: 'standalone',
    description:
      'Three.js 三维示例集合（迁移自 curio 示例库）：几何/材质/灯光/加载器/CSS2D 标注等主库示例，另设 WebGPU、课程序列与 WebXR 分区。',
  },
  {
    id: 'webgl',
    name: 'WebGL / 图形学',
    nav: 'standalone',
    description: '原生 WebGL 与图形学示例集合（迁移自 curio 示例库）：kaikeba/study 教学序列、ogl 渲染栈、创作编码与数据可视化专题。',
  },
  {
    id: 'cesium',
    name: 'Cesium',
    nav: 'standalone',
    description: 'Cesium 三维地球示例集合（迁移自 curio 示例库）：影像/地形/WMTS 等图层接入、实体与几何、粒子与后期特效、3D Tiles 城市、离线瓦片应用。',
  },
]
