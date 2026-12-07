/**
 * 查询同义词 / 意图词典。
 *
 * 维护约定：
 * - terms 只写用户可能输入的说法，不写“正确术语”本身之外的长句；
 * - categories / tags 必须来自 src/data/charts/*.json 或 bigscreenData 的真实值，
 *   否则只会产生“看起来有规则、实际不加分”的死规则；
 * - strict* 只给明确词（“大屏”“地图”“Three.js”），模糊词只加分不过滤。
 */
export interface SynonymGroup {
  id: string
  label: string
  terms: string[]
  libraries?: string[]
  strictLibraries?: boolean
  categories?: string[]
  tags?: string[]
  output?: 'chart' | 'bigscreen'
  strictOutput?: boolean
  requiresMap?: boolean
  strictMap?: boolean
  requiresGl?: boolean
  strictGl?: boolean
  difficulty?: string
  /**
   * 形态 / 风格 / 平台类修饰词（大屏、深色、3D、库名等）：查询里的“定语”而非
   * “主题”。意图解析会把这类词与内容主题词分开，打分时主题词命中标题才有
   * 大额加分，修饰词不参与主题判定。
   */
  modifier?: true
}

export const SYNONYM_GROUPS: SynonymGroup[] = [
  {
    id: 'bigscreen',
    modifier: true,
    label: '大屏',
    terms: ['大屏', '看板', '驾驶舱', '监控中心', '指挥中心', '展厅', '大屏模板', '数据大屏'],
    output: 'bigscreen',
    strictOutput: true,
  },
  {
    id: 'bigscreen-report',
    modifier: true,
    label: '汇报场景',
    terms: ['汇报', '演示', '经营分析', '月报', '周报', '管理驾驶舱'],
    output: 'bigscreen',
    tags: ['报表', '汇报', '经营'],
  },
  {
    id: 'map-strict',
    label: '地图',
    terms: ['地图', '地理', '热力', '迁徙', '轨迹', '点位', '行政区', '空间分布', 'gis'],
    requiresMap: true,
    strictMap: true,
    tags: ['地图', '地理'],
  },
  {
    id: 'map-soft',
    label: '区域',
    terms: ['区域', '省市', '全国', '城市', '地区', '省份'],
    requiresMap: true,
  },
  {
    id: 'geo3d',
    label: '3D 地图',
    terms: ['3d地图', '3d 地图', '三维地图'],
    requiresMap: true,
    strictMap: true,
    requiresGl: true,
    strictGl: true,
  },
  {
    id: 'graph',
    label: '关系网络',
    terms: ['关系', '网络', '拓扑', '知识图谱', '力导向', '桑基', '和弦', '树图', '矩形树图', '旭日图'],
    categories: ['关系图', '桑基图', '树图', '矩形树图', '旭日图', '和弦图', 'sankey'],
    tags: ['关系', '桑基', '树图', '和弦'],
  },
  {
    id: 'sankey',
    label: '桑基/流向',
    terms: ['桑基', '流量', '流向', '能量流'],
    categories: ['桑基图', 'sankey'],
    tags: ['桑基', '流向'],
  },
  {
    id: 'radar',
    label: '雷达',
    terms: ['雷达', '多维', '能力模型'],
    categories: ['雷达图', 'radar'],
    tags: ['雷达'],
  },
  {
    id: 'funnel',
    label: '漏斗',
    terms: ['漏斗', '转化', '转化率'],
    categories: ['漏斗图', 'funnel'],
    tags: ['漏斗'],
  },
  {
    id: 'kline',
    label: 'K 线',
    terms: ['k线', 'k 线', '股票图', '蜡烛图', '金融时序'],
    categories: ['K线图', 'stock'],
    tags: ['K线', '股票'],
  },
  {
    id: 'calendar',
    label: '日历/时间轴',
    terms: ['日历', '时间轴', '日历坐标'],
    categories: ['日历坐标'],
    tags: ['日历', '时间轴'],
  },
  {
    id: 'wordcloud',
    label: '词云',
    terms: ['词云', '文字云'],
    tags: ['词云'],
  },
  {
    id: 'liquid',
    label: '水球',
    terms: ['水球', '水位', '液体', '水波'],
    tags: ['水球', '液体'],
  },
  {
    id: 'line',
    label: '折线',
    terms: ['折线图', '折线'],
    categories: ['折线图'],
    tags: ['折线'],
  },
  {
    id: 'area',
    label: '面积',
    terms: ['面积图', '面积'],
    categories: ['面积图', '折线图'],
    tags: ['面积'],
  },
  {
    id: 'trend',
    label: '趋势',
    terms: ['趋势', '走势', '增长', '时间序列'],
    categories: ['折线图', '面积图', 'dual-line'],
    tags: ['趋势', '折线', '面积'],
  },
  {
    id: 'ranking',
    label: '排名/对比',
    terms: ['排名', '排行', '榜单', 'top', '对比', '同比', '环比'],
    tags: ['排名', '排行', '对比', 'top'],
  },
  {
    id: 'composition',
    label: '占比/构成',
    terms: ['占比', '构成', '结构', '份额', '百分比', '饼图', '环形'],
    categories: ['饼图', '旭日图', '矩形树图', '树图'],
    tags: ['占比', '饼图', '构成'],
  },
  {
    id: 'distribution',
    label: '分布',
    terms: ['分布', '直方', '箱线', '散点', '密度', '热力'],
    categories: ['散点图', '盒须图', '热力图', 'histogram'],
    tags: ['分布', '散点', '热力'],
  },
  {
    id: 'dashboard',
    label: '仪表盘',
    terms: ['仪表盘', '仪表', 'gauge', '指标', 'kpi'],
    categories: ['仪表盘', 'gauge'],
    tags: ['仪表盘', '指标'],
  },
  {
    id: 'realtime',
    modifier: true,
    label: '实时',
    terms: ['实时', '动态', '滚动', '刷新', '监控'],
    tags: ['实时', '动态', '监控'],
  },
  {
    id: 'dark',
    modifier: true,
    label: '深色',
    terms: ['深色', '暗色', '暗黑', '黑色', '科技感', '酷炫', '赛博'],
    tags: ['深色', '暗色', '科技感', '酷炫'],
  },
  {
    id: 'animation',
    label: '动画',
    terms: ['动画', '动效', '粒子', '过渡', '交互'],
    tags: ['动画', '动效', '粒子'],
  },
  {
    id: 'three',
    modifier: true,
    label: 'Three.js',
    terms: ['three', 'three.js', 'threejs'],
    libraries: ['three'],
    strictLibraries: true,
  },
  {
    id: 'shader',
    label: '着色器',
    terms: ['着色器', 'shader', 'glsl'],
    categories: ['GLSL 着色器语言', '着色器与后期'],
    tags: ['着色器', 'shader'],
  },
  {
    id: 'webgl',
    modifier: true,
    label: 'WebGL',
    terms: ['webgl', 'web gl', 'glsl', '着色器', 'shader'],
    libraries: ['webgl'],
    strictLibraries: true,
    requiresGl: true,
    strictGl: true,
  },
  {
    id: 'cesium',
    modifier: true,
    label: 'Cesium',
    terms: ['cesium'],
    libraries: ['cesium'],
    strictLibraries: true,
  },
  {
    id: 'earth',
    label: '地球',
    terms: ['地球', '地球仪', '三维地球', '数字地球'],
    // 宽松偏向三个 3D 库（soft boost，非 strict）：three 粒子地球、webgl TopoJSON 地球、
    // cesium 全球类条目在「地球」类查询里都吃 +2 意图分；此前只锁 cesium，导致
    // three/webgl 的地球示例永远排不进来
    libraries: ['three', 'webgl', 'cesium'],
    requiresGl: true,
  },
  {
    id: '3d',
    modifier: true,
    label: '3D',
    terms: ['3d', '三维', '立体'],
    requiresGl: true,
  },
  {
    id: '3d-scene',
    label: '3D 场景',
    terms: ['3d场景', '三维场景', '场景漫游', '机房漫游'],
    requiresGl: true,
  },
  {
    id: 'gl',
    modifier: true,
    label: 'GL',
    terms: ['gl', 'gpu', 'webgpu'],
    requiresGl: true,
    strictGl: true,
  },
  {
    id: 'finance',
    label: '金融',
    terms: ['金融', '银行', '交易', '股票', '证券', '风控', '保险'],
    tags: ['金融', '银行', '交易', '股票', '风控'],
  },
  {
    id: 'government',
    label: '政务/公安',
    terms: ['政务', '公安', '警务', '警情', '消防', '应急', '政府', '城市治理'],
    tags: ['政务', '公安', '警务', '消防', '应急'],
  },
  {
    id: 'industry',
    label: '工业',
    terms: ['工业', '制造', '设备', '工厂', '压力容器', '产线', '能源', '电力'],
    tags: ['工业', '设备', '电力', '能源', '压力容器'],
  },
  {
    id: 'logistics',
    label: '物流',
    terms: ['物流', '仓储', '配送', '运输', '外卖', '快递'],
    tags: ['物流', '配送', '外卖', '快递'],
  },
  {
    id: 'ecommerce',
    label: '电商/销售',
    terms: ['电商', '零售', '订单', '商品', '销量', '销售', 'gmv'],
    tags: ['电商', '销售', '销量', '订单', '商品'],
  },
  {
    id: 'iot',
    label: '物联网',
    terms: ['物联网', 'iot', '设备监控', '告警', '传感器'],
    tags: ['物联网', '设备', '告警'],
  },
  {
    id: 'mobile',
    modifier: true,
    label: '移动端',
    terms: ['移动端', '手机', '小屏', 'h5'],
    tags: ['移动端', '手机', 'H5'],
  },
  {
    id: 'agriculture',
    label: '农业',
    terms: ['农业', '种植', '茶叶', '溯源', '农产品'],
    tags: ['农业', '茶叶', '溯源'],
  },
  {
    id: 'ecology',
    label: '生态',
    terms: ['生态', '自然保护', '环保', '环境'],
    tags: ['生态', '环保', '自然保护'],
  },
  {
    id: 'teaching',
    modifier: true,
    label: '入门/教学',
    terms: ['入门', '基础', '教学', '学习', '教程', '示例', '新手'],
    difficulty: 'beginner',
    tags: ['基础', '入门'],
  },
  {
    id: 'advanced',
    modifier: true,
    label: '进阶',
    terms: ['进阶', '高级', '复杂', '性能', '优化'],
    difficulty: 'advanced',
    tags: ['进阶', '性能'],
  },
]
