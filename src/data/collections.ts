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
    description: '月报、季报与管理驾驶舱常用的图表组合，重点是让数字有结论、有对比。',
    audience: '销售 / 运营 / 管理层',
    cover: '/bigscreen-thumbnails/report-dashboard.webp',
    items: [
      {
        type: 'chart',
        id: 'line-simple',
        library: 'echarts',
        reason: '基础折线图：趋势汇报的最小完整配置。',
      },
      {
        type: 'chart',
        id: 'bar-simple',
        library: 'echarts',
        reason: '基础柱状图：同比、环比与分类对比的起点。',
      },
      {
        type: 'chart',
        id: 'antv-pie-basic',
        library: 'antv',
        reason: '基础饼图：占比结构，适合放在汇报首页。',
      },
      {
        type: 'chart',
        id: 'bar-waterfall',
        library: 'echarts',
        reason: '瀑布图：把利润构成拆成可解释的增减项。',
      },
      {
        type: 'chart',
        id: 'funnel',
        library: 'echarts',
        reason: '漏斗图：客户转化与流程损耗一眼可见。',
      },
      {
        type: 'chart',
        id: 'radar',
        library: 'echarts',
        reason: '基础雷达图：多渠道能力对比，适合多维评分。',
      },
      {
        type: 'bigscreen',
        id: 'report-dashboard',
        library: 'bigscreen',
        reason: '报表型大屏：销售、关键词、分类排行与地图分布。',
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
        id: 'effectScatter-bmap',
        library: 'echarts',
        reason: '百度地图上的空气质量散点：城市点位与视觉映射。',
      },
      {
        type: 'chart',
        id: 'geo-svg-map',
        library: 'echarts',
        reason: 'SVG 地图：不依赖 GeoJSON，适合自定义行政区划。',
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
    id: 'relationship',
    title: '关系网络',
    description: '风控、知识图谱与组织分析常用的关系表达：力导向、桑基、树图与层级图。',
    audience: '风控 / 知识图谱 / 社交',
    cover: '/echarts-thumbs/graph.webp',
    items: [
      {
        type: 'chart',
        id: 'graph',
        library: 'echarts',
        reason: '悲惨世界人物关系图：关系图入门的经典样本。',
      },
      {
        type: 'chart',
        id: 'graph-force-dynamic',
        library: 'echarts',
        reason: '动态增加图节点：适合实时风控与增量关系。',
      },
      {
        type: 'chart',
        id: 'tree-basic',
        library: 'echarts',
        reason: '从左到右树状图：组织架构与层级分类。',
      },
      {
        type: 'chart',
        id: 'treemap-simple',
        library: 'echarts',
        reason: '基础矩形树图：用面积表达层级占比。',
      },
      {
        type: 'chart',
        id: 'sunburst-simple',
        library: 'echarts',
        reason: '基础旭日图：多层级的环形下钻结构。',
      },
      {
        type: 'chart',
        id: 'chord-simple',
        library: 'echarts',
        reason: '基础和弦图：双向关系与流量强度。',
      },
      {
        type: 'chart',
        id: 'sankey-simple',
        library: 'echarts',
        reason: '基础桑基图：流向、转化与能量分配。',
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
        id: 'gl-animating-contour-on-globe',
        library: 'echarts',
        reason: '地球等值线动画：ECharts GL 的轻量三维表达。',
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
    description: '培训与课程的第一组例子：每类图形只保留一个最小可运行版本，先跑通再扩展。',
    audience: '新手 / 培训 / 课程',
    cover: '/echarts-thumbs/line-simple.webp',
    items: [
      {
        type: 'chart',
        id: 'line-simple',
        library: 'echarts',
        reason: 'ECharts 第一张图：坐标轴、系列与提示框。',
      },
      {
        type: 'chart',
        id: 'bar-simple',
        library: 'echarts',
        reason: 'ECharts 柱状图：分类对比的最小配置。',
      },
      {
        type: 'chart',
        id: 'scatter-simple',
        library: 'echarts',
        reason: 'ECharts 散点图：两个连续变量的关系。',
      },
      {
        type: 'chart',
        id: 'antv-pie-basic',
        library: 'antv',
        reason: 'AntV 饼图：G2Plot 的声明式写法。',
      },
      {
        type: 'chart',
        id: 'antv-area-basic',
        library: 'antv',
        reason: 'AntV 面积图：趋势与累计量的表达。',
      },
      {
        type: 'chart',
        id: 'hello-world',
        library: 'webgl',
        reason: 'WebGL Hello world：着色器与绘制管线的最小闭环。',
      },
      {
        type: 'chart',
        id: 'switchView',
        library: 'cesium',
        reason: 'Cesium 视角切换：相机与场景的第一课。',
      },
      {
        type: 'chart',
        id: 'graph-simple',
        library: 'echarts',
        reason: 'ECharts 关系图：节点、边与布局的入门。',
      },
    ],
  },
]

export function getCollection(id: string): Collection | undefined {
  return COLLECTIONS.find((collection) => collection.id === id)
}
