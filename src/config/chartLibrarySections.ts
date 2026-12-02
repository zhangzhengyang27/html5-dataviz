/**
 * 非 three 图表库的列表分区。
 *
 * 为什么不在数据里加 section 字段：四个库的示例已经带稳定的语义分类，
 * 分区只是“把若干分类归成一组”的展示层概念。用分类集合映射可以避免
 * 941 条数据迁移、manifest 重生成和详情页字段扩散；URL 只暴露 group id。
 *
 * 约束：每个库的 categories 必须恰好覆盖该库全部分类，不能重复；
 * 单测会守住这一点，防止新增分类后从某个 tab 里“消失”。
 */
export interface ChartLibrarySection {
  /** URL ?group= 的值，保持短横线小写 */
  id: string
  /** tab 文案，控制在 6 个字以内，移动端一行能放下 */
  label: string
  /** 该分区包含的分类名，必须与数据里的 category 完全一致 */
  categories: string[]
}

/**
 * 分类与分区是两层过滤：?group= 先展开成分类集合，?cat= 再收窄。
 * 分享链接可能把 A 分区的分类和 B 分区拼在一起，API 交集为空时页面会显示空列表。
 * 进入页面前把不属于当前分区的分类清掉，回到该分区的“全部”视图。
 */
export function fitCategoryToGroup(
  category: string,
  allowedCategories: readonly string[] | undefined
): string {
  if (!category || !allowedCategories) return category
  return allowedCategories.includes(category) ? category : ''
}

export const CHART_LIBRARY_SECTIONS: Record<string, ChartLibrarySection[]> = {
  echarts: [
    {
      id: 'basic',
      label: '基础图表',
      categories: [
        '柱状图',
        '折线图',
        '散点图',
        '饼图',
        '仪表盘',
        '雷达图',
        '盒须图',
        '漏斗图',
        '热力图',
        'K线图',
        '象形柱图',
        '日历坐标',
        '数据集',
        '主题河流图',
        '图形组件',
      ],
    },
    {
      id: 'relation',
      label: '关系层级',
      categories: ['矩阵图', '关系图', '桑基图', '旭日图', '树图', '矩形树图', '和弦图', '平行坐标'],
    },
    {
      id: 'geo3d',
      label: '地理 3D',
      categories: [
        '地图',
        '3D 柱状图',
        '3D 曲面图',
        '地球仪',
        '3D 散点图',
        '3D 路径图',
        '3D 地图',
        '3D 地理坐标',
        '粒子流图',
        'GL 关系图',
        'GL 散点图',
        '3D 折线图',
        'GL 路径图',
      ],
    },
    {
      id: 'custom',
      label: '自定义',
      categories: ['自定义系列'],
    },
  ],
  antv: [
    {
      id: 'basic',
      label: '基础统计',
      categories: ['柱状图', '折线图', '面积图', '饼图', '散点图', '玫瑰图', '热力图', 'radar', 'histogram'],
    },
    {
      id: 'relation',
      label: '关系层级',
      categories: ['venn', 'sunburst', 'circle-packing', 'sankey', 'chord', 'word-cloud'],
    },
    {
      id: 'advanced',
      label: '进阶图表',
      categories: [
        'gauge',
        'funnel',
        'liquid',
        'bullet',
        'box',
        'violin',
        'waterfall',
        'radial-bar',
        'bidirectional-bar',
        'tiny-area',
        'tiny-column',
        'tiny-line',
        'progress',
        'ring-progress',
        'stock',
      ],
    },
    {
      id: 'component',
      label: '组件案例',
      categories: [
        '案例',
        'pattern',
        'annotation',
        'legend',
        '通用',
        'column-line',
        'brush',
        'multi-view',
        'dual-line',
        'grouped-column-line',
        'stacked-column-line',
        'basic',
        'custom-pattern',
        'custom-shape',
        'label',
        'tooltip',
        'grouped-stacked-line',
        'animation',
      ],
    },
  ],
  webgl: [
    {
      id: 'course',
      label: '课程',
      categories: ['WebGL 入门与绘制', '矩阵变换与三维世界', 'GLSL 着色器语言'],
    },
    {
      id: 'graphics',
      label: '图形着色',
      categories: ['生成艺术', '2D 图形算法', '动画与交互', '纹理与像素处理'],
    },
    {
      id: 'scene',
      label: '场景应用',
      categories: ['数据可视化应用', '3D 场景与地球', '渲染性能优化', '光照与后处理'],
    },
  ],
  cesium: [
    { id: 'basic', label: '基础', categories: ['基础功能'] },
    { id: 'layer', label: '图层', categories: ['图层管理', '离线应用'] },
    { id: 'effects', label: '特效', categories: ['进阶特效', '视觉特效'] },
    { id: 'apps', label: '综合', categories: ['综合应用', '工具方法'] },
  ],
}
