<!--
  区域销售大盘环比分析组件 (AreaSalesComparison Component)
  功能：展示区域销售大盘环比分析数据，使用自动滚动表格展示各城市的销售指标
  特点：
    - 显示多个城市的销售数据（城市订单量、店铺数、接单骑手人数、新店铺数量、人均订单量）
    - 使用自动滚动表格组件展示数据，支持大量数据滚动展示
    - 序号列使用不同颜色的圆点标识（偶数行绿色，奇数行蓝色）
    - 店铺数和新店铺数量字段使用特殊颜色高亮显示
    - 深色背景设计，适合数据可视化大屏
  组件依赖：
    - AutoScrollTable: 自动滚动表格组件，用于展示大量数据并支持自动滚动
-->
<template>
  <div class="w-full h-full bg-[rgb(55,55,55)] py-5 px-10 box-border overflow-hidden">
    <!-- 标题 -->
    <div class="text-[36px] ml-5">区域销售大盘环比分析</div>

    <!-- 表格容器 -->
    <div class="w-full h-[880px] mt-5 py-[30px] bg-[rgb(40,40,40)] box-border overflow-hidden">
      <AutoScrollTable :config="config" class="w-full h-[820px] bg-[rgb(40,40,40)]" />
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import AutoScrollTable from './AutoScrollTable.vue'

const props = defineProps({
  /**
   * 区域销售数据数组
   * @type {Array<Object>}
   * @required
   * 每个对象包含：
   *   - order: 城市订单量
   *   - shop: 店铺数
   *   - rider: 接单骑手人数
   *   - newShop: 新店铺数量
   *   - avgOrder: 人均订单量
   */
  data: {
    type: Array,
    default: () => [],
  },
})

// ==================== 常量定义 ====================

/** 表头配置 */
const TABLE_HEADERS = ['城市订单量', '店铺数', '接单骑手人数', '新店铺数量', '人均订单量']

/** 数据字段映射配置 */
const DATA_FIELDS = ['order', 'shop', 'rider', 'newShop', 'avgOrder']

/** 需要高亮显示的列索引（店铺数和新店铺数量） */
const HIGHLIGHT_COLUMNS = [1, 3]

/** 高亮颜色 */
const HIGHLIGHT_COLOR = 'rgb(178,209,126)'

/** 序号列圆点颜色配置 */
const INDEX_COLORS = {
  even: 'rgb(72,122,72)', // 偶数行绿色
  odd: 'rgb(38,88,104)', // 奇数行蓝色
}

/** 表格默认配置 */
const DEFAULT_CONFIG = {
  index: true,
  indexHeader: '',
  rowNum: 12,
  headerBGC: 'rgb(90, 90, 90)',
  oddRowBGC: 'rgb(40, 40, 40)',
  evenRowBGC: 'rgb(55, 55, 55)',
  headerHeight: 55,
  headerFontSize: 24,
  columnFontSize: 24,
  columnMarginTop: 20,
  columnMarginRight: 20,
  columnWidth: [80],
  autoPlay: true,
  columnStyle: [{ background: 'rgb(40, 40, 40)' }],
}

// ==================== 工具函数 ====================

/**
 * 生成序号列的 HTML 样式
 * @param {number} index - 行索引
 * @returns {string} 序号列的 HTML 字符串
 */
const createIndexColumn = (index) => {
  const color = index % 2 === 0 ? INDEX_COLORS.even : INDEX_COLORS.odd
  return `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;">
    <div style="width:15px;height:15px;background:${color};border-radius:50%;border:1px solid #fff;"/>
  </div>`
}

/**
 * 生成表格单元格的 HTML 内容
 * @param {string|number} text - 单元格文本内容
 * @param {number} columnIndex - 列索引
 * @returns {string} 单元格的 HTML 字符串
 */
const createCellContent = (text, columnIndex) => {
  const shouldHighlight = HIGHLIGHT_COLUMNS.includes(columnIndex)
  if (shouldHighlight) {
    return `<div style="color:${HIGHLIGHT_COLOR}">${text}</div>`
  }
  return `<div>${text}</div>`
}

/**
 * 处理表格数据
 * 将原始数据转换为表格配置所需的格式
 * @param {Array} rawData - 原始数据数组
 * @returns {Object} 包含 data、align、columnIndex 的对象
 */
const processTableData = (rawData) => {
  const data = []
  const align = []
  const columnIndex = []

  rawData.forEach((item, rowIndex) => {
    // 初始化行数据和对齐方式
    data[rowIndex] = []
    align[rowIndex] = 'center'

    // 生成序号列样式
    columnIndex[rowIndex] = createIndexColumn(rowIndex)

    // 遍历数据字段，生成单元格内容
    DATA_FIELDS.forEach((field, colIndex) => {
      const text = item[field] ?? ''
      data[rowIndex].push(createCellContent(text, colIndex))
    })
  })

  return { data, align, columnIndex }
}

// ==================== 响应式数据 ====================

/** 自动滚动表格配置 */
const config = ref(null)

/**
 * 监听数据变化，生成表格配置
 * 使用 computed 计算配置，当数据变化时自动更新
 */
watch(
  () => props.data,
  () => {
    if (!props.data || props.data.length === 0) {
      config.value = null
      return
    }

    const { data, align, columnIndex } = processTableData(props.data)

    config.value = {
      header: TABLE_HEADERS,
      data,
      align,
      columnIndex,
      ...DEFAULT_CONFIG,
    }
  },
  { immediate: true }
)
</script>
