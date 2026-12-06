/**
 * 任务型集合：用户不必先理解“库”，而是按“我要做什么”进入。
 *
 * 条目只存 id + 类型 + 推荐理由；标题、分类、缩略图在页面加载时从
 * 现有数据源解析，避免集合与应用数据各维护一份、逐渐漂移。
 */
export type CollectionItemType = 'chart' | 'bigscreen'

export interface CollectionItem {
  type: CollectionItemType
  id: string
  /** 图表示例必填；大屏固定为 bigscreen */
  library: string
  /** 为什么这个条目适合该场景，显示在卡片上 */
  reason: string
}

export interface Collection {
  id: string
  title: string
  description: string
  audience: string
  cover: string
  items: CollectionItem[]
}

export const COLLECTIONS: Collection[] = [
  {
    id: 'monitoring',
    title: '监控大屏',
    description: '园区、产线、警务与消防的实时监控模板，先把“看什么”定下来，再替换数据。',
    audience: '运维 / 园区 / 工业',
    cover: '/bigscreen-thumbnails/police-monitor.webp',
    items: [
      {
        type: 'bigscreen',
        id: 'business-dashboard',
        library: 'bigscreen',
        reason: '外卖业务总览：用户、订单、地图与趋势一屏收齐。',
      },
      {
        type: 'bigscreen',
        id: 'pressure-vessel',
        library: 'bigscreen',
        reason: '工业设备监控：压力容器、地图点位与实时指标。',
      },
      {
        type: 'bigscreen',
        id: 'police-monitor',
        library: 'bigscreen',
        reason: '公安综合监控：视频、地图与数据分析的典型组合。',
      },
      {
        type: 'bigscreen',
        id: 'fire-monitor',
        library: 'bigscreen',
        reason: '消防值守场景：地图、告警与实时数据密度适中。',
      },
      {
        type: 'bigscreen',
        id: 'ioftv-bigscreen',
        library: 'bigscreen',
        reason: '物联网设备监控：总览、告警、安装计划与地图分布。',
      },
      {
        type: 'bigscreen',
        id: 'smart-center-stats',
        library: 'bigscreen',
        reason: '网络能力监控：实时指标、时间轴与数据总览。',
      },
      {
        type: 'bigscreen',
        id: 'sc-datav-demo2',
        library: 'bigscreen',
        reason: '3D 四川地图暗色版：电力监控与光束边界效果。',
      },
    ],
  },
  {
    id: 'reporting',
    title: '经营汇报',
    description:
      '月报、季报与管理驾驶舱常用的汇报型大屏：销售、电商、银行与通用模板，重点是让数字有结论、有对比。',
    audience: '销售 / 运营 / 管理层',
    cover: '/bigscreen-thumbnails/report-dashboard.webp',
    items: [
      {
        type: 'bigscreen',
        id: 'report-dashboard',
        library: 'bigscreen',
        reason: '报表大屏：销售额分析、关键词搜索、分类排行与地图分布。',
      },
      {
        type: 'bigscreen',
        id: 'sales-analysis',
        library: 'bigscreen',
        reason: '销售大数据分析：世界地图配销售指标图表。',
      },
      {
        type: 'bigscreen',
        id: 'echarts-vision',
        library: 'bigscreen',
        reason: '电商监控：销量趋势、商家分布、地区排行与库存分析。',
      },
      {
        type: 'bigscreen',
        id: 'data-analysis-template',
        library: 'bigscreen',
        reason: '通用数据分析模板：多种图表组件，换数据即可用。',
      },
      {
        type: 'bigscreen',
        id: 'bank-data-viz',
        library: 'bigscreen',
        reason: '银行业务数据展示：多种图表类型并排的汇报版式。',
      },
      {
        type: 'bigscreen',
        id: 'dashboard',
        library: 'bigscreen',
        reason: '管理驾驶舱：地图、排行榜、胶囊图与水球图。',
      },
      {
        type: 'bigscreen',
        id: 'mobile-sales-dashboard',
        library: 'bigscreen',
        reason: '销售专题：指标、趋势、流向地图与分类占比的完整组合。',
      },
    ],
  },
  {
    id: 'geo',
    title: '地理态势',
    description: '从二维地图到三维地球，覆盖区域分布、迁徙飞线、物流轨迹与城市态势。',
    audience: '政务 / 物流 / 区域分析',
    cover: '/bigscreen-thumbnails/sc-datav-demo0.webp',
    items: [
      {
        type: 'chart',
        id: 'b-globe',
        library: 'webgl',
        reason: 'TopoJSON 3D 地球：把国界数据画成贴图，贴到三维球面上。',
      },
      {
        type: 'chart',
        id: 'cz-flyLine',
        library: 'cesium',
        reason: 'Cesium 流动飞线：迁徙、物流与航线态势的基础件。',
      },
      {
        type: 'chart',
        id: 'beam',
        library: 'webgl',
        reason: 'WebGL 地球光束飞线：轻量三维地球的另一种做法。',
      },
      {
        type: 'chart',
        id: 'globeMap',
        library: 'cesium',
        reason: 'Cesium 地球贴图：影像、地形与三维地球底图。',
      },
      {
        type: 'bigscreen',
        id: 'sc-datav-demo0',
        library: 'bigscreen',
        reason: '3D 四川经济运行监测：省域经济态势的成品参考。',
      },
      {
        type: 'bigscreen',
        id: 'logistics-center',
        library: 'bigscreen',
        reason: '智慧物流服务中心：地图、轨迹与物流指标组合。',
      },
    ],
  },
  {
    id: 'three-d',
    title: '3D 展示',
    description: '产品展厅、数字孪生与教学演示的三维素材，从模型、后期到物理模拟。',
    audience: '产品 / 展厅 / 教学',
    cover: '/bigscreen-thumbnails/sc-datav-demo3.webp',
    items: [
      {
        type: 'chart',
        id: 'windTurbineWake',
        library: 'three',
        reason: '风力涡轮机尾迹：模型、环境与交互的综合示例。',
      },
      {
        type: 'chart',
        id: 'machineRoom',
        library: 'three',
        reason: '机房展示：数字孪生机房的空间组织参考。',
      },
      {
        type: 'chart',
        id: '2-BloomEffect',
        library: 'three',
        reason: '辉光后期：展厅大屏最常见的氛围增强。',
      },
      {
        type: 'chart',
        id: '4-ClothSimulation',
        library: 'three',
        reason: '布料模拟：物理交互与材质表现。',
      },
      {
        type: 'chart',
        id: 'globeMap',
        library: 'cesium',
        reason: 'Cesium 地球贴图：三维地球与地理底图。',
      },
      {
        type: 'chart',
        id: 'pointsEarth',
        library: 'three',
        reason: '粒子地球：点云加自定义着色器，地球的另一类表现。',
      },
      {
        type: 'bigscreen',
        id: 'sc-datav-demo3',
        library: 'bigscreen',
        reason: '3D 风力涡轮机大屏：从单例到成品的组合方式。',
      },
      {
        type: 'chart',
        id: 'beam',
        library: 'webgl',
        reason: 'WebGL 地球光束飞线：不引入 Three 的轻量方案。',
      },
    ],
  },
  {
    id: 'learning',
    title: '教学示例',
    description:
      '三维教学的第一组例子：Three.js 场景图与原生 WebGL 绘制各取四个最小可运行版本，先跑通再扩展。',
    audience: '新手 / 培训 / 课程',
    cover: '/example-thumbs/threejs-lesson/05-scenegraph/tank.jpg',
    items: [
      {
        type: 'chart',
        id: 'tank',
        library: 'three',
        reason: '坦克：用场景图把多个部件组装成一个整体，带实时阴影。',
      },
      {
        type: 'chart',
        id: 'universe',
        library: 'three',
        reason: '太阳系：太阳、地球、月亮的父子层级，理解场景图。',
      },
      {
        type: 'chart',
        id: '2-GuiDebug',
        library: 'three',
        reason: '控制面板调试：用调试面板实时调参，并切换线框模式。',
      },
      {
        type: 'chart',
        id: '3-BufferGeometry',
        library: 'three',
        reason: '缓冲几何体：用顶点坐标与索引定义一个矩形。',
      },
      {
        type: 'chart',
        id: '1-刷底色',
        library: 'webgl',
        reason: '刷底色：获取 WebGL 上下文并清屏，最小闭环。',
      },
      {
        type: 'chart',
        id: '3-多姿多彩的画布',
        library: 'webgl',
        reason: '多姿多彩的画布：让清屏颜色随时间变化。',
      },
      {
        type: 'chart',
        id: '1-js改变点位',
        library: 'webgl',
        reason: 'js 改变点位：把顶点位置从 JS 传给着色器。',
      },
      {
        type: 'chart',
        id: '10-绘制圆点',
        library: 'webgl',
        reason: '绘制圆点：点击画布画点，用片元着色器把方点裁成圆。',
      },
    ],
  },
]

export function getCollection(id: string): Collection | undefined {
  return COLLECTIONS.find((collection) => collection.id === id)
}
