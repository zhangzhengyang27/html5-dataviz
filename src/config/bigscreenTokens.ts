/**
 * 大屏可视化设计令牌（Design Tokens）
 *
 * 所有大屏页面必须引用此文件中的令牌，禁止硬编码散落颜色。
 * 基准分辨率：1920×1080，通过 DatavContainer 等比缩放。
 */

// ─── 配色系统 ───
export const BS_COLORS = {
  /** 主色 - 科技蓝 */
  primary: '#257dff',
  /** 强调色 - 青色（核心数值） */
  accent: '#00d4ff',
  /** 辅助强调 - 亮青 */
  accentLight: '#00f2fe',

  /** 数据色板（图表 series 依次取色） */
  chart: ['#257dff', '#00d4ff', '#50e3c2', '#f5a623', '#ff6b6b', '#7b2fff', '#f093fb', '#7ed321'],

  /** 功能色 */
  success: '#50e3c2',
  warning: '#f5a623',
  danger: '#ff6b6b',
  info: '#4a90e2',

  /** 文本色 */
  textPrimary: '#ffffff',
  textSecondary: '#c3cbde',
  textMuted: 'rgba(195, 203, 222, 0.6)',

  /** 轴线 / 分割线 */
  axisLine: 'rgba(255, 255, 255, 0.1)',
  splitLine: 'rgba(255, 255, 255, 0.05)',

  /** 面板背景 */
  panelBg: 'linear-gradient(135deg, rgba(15, 23, 50, 0.85) 0%, rgba(10, 18, 40, 0.9) 100%)',
  panelBorder: 'rgba(37, 125, 255, 0.2)',
  panelBorderHover: 'rgba(0, 212, 255, 0.4)',
} as const

// ─── 字体层级 ───
export const BS_TYPO = {
  /** 大屏主标题（BigScreenHeader 内部使用） */
  screenTitle: { size: '32px', weight: 700, tracking: '8px' },
  /** 核心 KPI 数值 */
  kpiValue: { size: '36px', weight: 700, family: 'DIN Alternate, Bahnschrift, monospace' },
  /** 次要数值 */
  subValue: { size: '24px', weight: 700, family: 'DIN Alternate, Bahnschrift, monospace' },
  /** 面板标题（DatavPanel 内部使用） */
  panelTitle: { size: '16px', weight: 600 },
  /** 正文标签 */
  label: { size: '13px', weight: 400 },
  /** 辅助文字 / 图表轴标签 */
  caption: { size: '12px', weight: 400 },
  /** 极小标注 */
  tiny: { size: '10px', weight: 400 },
} as const

// ─── 间距系统（16px 基准） ───
export const BS_SPACING = {
  /** 页面安全边距（main 区域 padding） */
  pagePadding: '20px',
  /** 面板间距（列/行 gap 统一） */
  panelGap: '16px',
  /** 面板内容 padding（DatavPanel 内部使用） */
  panelPadding: '16px',
  /** 紧凑间距（面板内部元素） */
  innerGap: '12px',
  /** 极小间距 */
  tightGap: '8px',
} as const

// ─── 布局比例参考 ───
export const BS_LAYOUT = {
  /** 经典三栏：左 25% 中 50% 右 25% */
  threeCol: { left: '25%', center: '50%', right: '25%' },
  /** 宽中栏三栏：左 22% 中 flex-1 右 22% */
  wideCenter: { side: '22%' },
  /** 双栏：主 70% 副 30% */
  mainSide: { main: '70%', side: '30%' },
  /** Header 高度 */
  headerHeight: '72px',
} as const

// ─── ECharts 统一配置片段 ───

/** 图表轴标签通用样式 */
export const bsAxisLabel = {
  color: BS_COLORS.textSecondary,
  fontSize: 11,
} as const

/** 图表轴线通用样式 */
export const bsAxisLine = {
  lineStyle: { color: BS_COLORS.axisLine },
} as const

/** 图表分割线通用样式 */
export const bsSplitLine = {
  lineStyle: { color: BS_COLORS.splitLine },
} as const

/** 图表 grid 通用配置 */
export const bsGrid = {
  top: 30,
  right: 16,
  bottom: 28,
  left: 48,
  containLabel: false,
} as const

/** 数值光晕 text-shadow */
export const BS_GLOW = {
  accent: '0 0 12px rgba(0, 212, 255, 0.5)',
  primary: '0 0 12px rgba(37, 125, 255, 0.5)',
  warning: '0 0 12px rgba(245, 166, 35, 0.5)',
  danger: '0 0 12px rgba(255, 107, 107, 0.5)',
} as const

/** 渐变色工具：生成 ECharts LinearGradient 常用双色 */
export function bsGradient(colorTop: string, colorBottom: string, horizontal = false) {
  return {
    type: 'linear' as const,
    x: 0,
    y: 0,
    x2: horizontal ? 1 : 0,
    y2: horizontal ? 0 : 1,
    colorStops: [
      { offset: 0, color: colorTop },
      { offset: 1, color: colorBottom },
    ],
  }
}
