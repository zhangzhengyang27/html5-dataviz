export interface BigScreenConfig {
  id: string
  title: string
  description: string
  category: string
  thumbnail: string
  /**
   * 大屏运行时布局。
   * screen：1920×1080 演示画布，由模板自己负责缩放；
   * report：长报表文档流，允许页面纵向滚动，不能塞进 1080 壳。
   */
  layout?: 'screen' | 'report'
  /**
   * 是否支持全局适配策略切换。
   * 默认 true；使用自带 ScaleScreen / 响应式移动布局的模板显式设 false。
   */
  fit?: boolean
}

export const bigscreenList: BigScreenConfig[] = [
  {
    id: 'business-dashboard',
    title: '业务数据可视化大屏',
    description: '外卖业务数据大屏，包含用户统计、地图可视化、实时订单趋势等模块。',
    category: '数据仪表盘',
    thumbnail: '/bigscreen-thumbnails/business-dashboard.webp',
  },
  {
    id: 'report-dashboard',
    title: '报表数据可视化大屏',
    description: '报表数据大屏，包含销售额分析、关键词搜索、分类排行、地图分布等模块。',
    category: '数据仪表盘',
    thumbnail: '/bigscreen-thumbnails/report-dashboard.webp',
    fit: false,
    // 报表页内容高度超过 1080，不能装进大屏画布；由详情页切换为文档流布局。
    layout: 'report',
  },
  {
    id: 'dashboard',
    title: '大数据可视化平台',
    description:
      '基于 big-screen-vue-datav 改造的大数据可视化平台，使用 ECharts 替代 DataV，包含地图、排行榜、胶囊图、水球图等模块。',
    category: '数据仪表盘',
    thumbnail: '/bigscreen-thumbnails/dashboard.webp',
    fit: false,
  },
  {
    id: 'cool-data-center',
    title: '酷炫智能大屏数据中心',
    description: '综合数据展示大屏，包含柱状图、折线图、饼图、排行榜等多种图表。',
    category: '企业通用',
    thumbnail: '/bigscreen-thumbnails/cool-data-center.webp',
  },
  {
    id: 'smart-center-stats',
    title: '大屏数据智慧中心统计',
    description: '网络能力监控大屏，包含实时指标、时间轴、数据总览等模块。',
    category: '政务',
    thumbnail: '/bigscreen-thumbnails/smart-center-stats.webp',
  },
  {
    id: 'pressure-vessel',
    title: '压力容器大屏',
    description: '工业压力容器监控大屏，包含地图、数据图表、实时监控。',
    category: '工业',
    thumbnail: '/bigscreen-thumbnails/pressure-vessel.webp',
  },
  {
    id: 'police-monitor',
    title: '警务综合监控管理平台',
    description: '公安综合监控大屏，包含视频监控、地图、数据分析。',
    category: '公安',
    thumbnail: '/bigscreen-thumbnails/police-monitor.webp',
  },
  {
    id: 'bank-data-viz',
    title: '银行数据可视化',
    description: '银行业务数据展示大屏，包含多种图表类型。',
    category: '金融',
    thumbnail: '/bigscreen-thumbnails/bank-data-viz.webp',
  },
  {
    id: 'fire-monitor',
    title: '翼兴消防监控',
    description: '消防监控数据大屏，包含地图、实时数据。',
    category: '消防',
    thumbnail: '/bigscreen-thumbnails/fire-monitor.webp',
  },
  {
    id: 'tea-traceability',
    title: '茶叶种植大数据溯源平台',
    description: '农业大数据溯源大屏，包含种植数据、溯源信息。',
    category: '农业',
    thumbnail: '/bigscreen-thumbnails/tea-traceability.webp',
  },
  {
    id: 'sales-analysis',
    title: '销售大数据分析',
    description: '销售数据可视化大屏，包含世界地图、数据图表。',
    category: '企业通用',
    thumbnail: '/bigscreen-thumbnails/sales-analysis.webp',
  },
  {
    id: 'logistics-center',
    title: '智慧物流服务中心',
    description: '物流数据监控大屏，包含地图、物流数据。',
    category: '物流',
    thumbnail: '/bigscreen-thumbnails/logistics-center.webp',
  },
  {
    id: 'command-center',
    title: '作战指挥室',
    description: '指挥调度大屏，包含地图、实时数据。',
    category: '政务',
    thumbnail: '/bigscreen-thumbnails/command-center.webp',
  },
  {
    id: 'data-analysis-template',
    title: '大数据可视化系统数据分析通用模版',
    description: '通用数据分析大屏模板，包含多种图表组件。',
    category: '企业通用',
    thumbnail: '/bigscreen-thumbnails/data-analysis-template.webp',
  },
  {
    id: 'nature-reserve',
    title: '自然保护地管理平台',
    description: '自然保护地生态监测大屏，包含气象指标、土壤水文、设备监测等模块。',
    category: '生态',
    thumbnail: '/bigscreen-thumbnails/nature-reserve.webp',
  },
  {
    id: 'sc-datav-demo0',
    title: '3D四川地图-经济运行监测',
    description: '3D四川省地图数据可视化，包含飞线动画、扫光效果、经济指标面板。',
    category: '3D可视化',
    thumbnail: '/bigscreen-thumbnails/sc-datav-demo0.webp',
    fit: false,
  },
  {
    id: 'sc-datav-demo1',
    title: '3D四川地图-经济监测增强版',
    description: '增强版3D四川省地图，包含热力图、柱状图、经济指标分析。',
    category: '3D可视化',
    thumbnail: '/bigscreen-thumbnails/sc-datav-demo1.webp',
    fit: false,
  },
  {
    id: 'sc-datav-demo2',
    title: '3D四川地图-电力监控暗色版',
    description: '暗色主题3D四川省地图，包含光束效果、边界线、电力监控数据。',
    category: '3D可视化',
    thumbnail: '/bigscreen-thumbnails/sc-datav-demo2.webp',
    fit: false,
  },
  {
    id: 'sc-datav-demo3',
    title: '3D风力涡轮机模型展示',
    description: '3D风力涡轮机模型展示，支持环境光照、自动旋转、鼠标交互。',
    category: '3D可视化',
    thumbnail: '/bigscreen-thumbnails/sc-datav-demo3.webp',
    fit: false,
  },
  {
    id: 'echarts-vision',
    title: '电商平台数据可视化',
    description:
      '基于 ECharts 的电商平台监控系统，包含销量趋势、商家分布、地区排行、热销占比、库存分析等模块。',
    category: '数据仪表盘',
    thumbnail: '/bigscreen-thumbnails/echarts-vision.webp',
  },
  {
    id: 'mobile-sales-dashboard',
    title: '移动端销售数据大屏',
    description:
      '基于 datavMobile 改造的移动端销售数据可视化大屏，包含销售额柱状图、趋势折线图、核心指标饼图、全国销售流向地图、商品分类旭日图、运营指标雷达图。',
    category: '数据仪表盘',
    thumbnail: '/bigscreen-thumbnails/mobile-sales-dashboard.webp',
    fit: false,
  },
  {
    id: 'ioftv-bigscreen',
    title: '大数据可视化监控大屏',
    description:
      '基于 big-screen-vue3 迁移的物联网设备监控大屏，包含设备总览、用户分布、设备告警、安装计划、地图分布、报警排名等模块。',
    category: '物联网',
    thumbnail: '/bigscreen-thumbnails/ioftv-bigscreen.webp',
    fit: false,
  },
]
