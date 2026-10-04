<template>
  <div class="w-full h-full">
    <v-chart class="w-full h-full" :option="option" autoresize />
  </div>
</template>

<!--
  水球图组件
  功能：以水球动画效果展示百分比数据
  颜色会根据数值范围自动变化（绿色/黄色/红色）
-->
<script setup>
import { computed } from 'vue'
import * as echarts from 'echarts'
import LiquidFill from '@echarts-x/custom-liquid-fill'
import { useReportStore } from '@/stores/reportStore'

// custom-liquid-fill 的 ESM 入口需手动注册，否则 renderItem: 'liquidFill' 不存在
echarts.use(LiquidFill)

const reportStore = useReportStore()

// ==================== 配置常量 ====================

/**
 * 颜色配置映射
 * 根据数值范围返回对应的颜色
 * 0-0.5: 绿色（良好）
 * 0.5-0.8: 黄色（警告）
 * 0.8-1: 红色（危险）
 */
const COLOR_RANGES = [
  { max: 0.5, color: 'rgba(97,216,0,.7)' },
  { max: 0.8, color: 'rgba(204,178,26,.7)' },
  { max: 1, color: 'rgba(241,47,28,.7)' },
]
/**
 * 默认颜色 - 当数值超出范围时使用
 */
const DEFAULT_COLOR = '#c7c7cb'

/**
 * 用户月同比增长百分比 - 从 store 获取
 * 数据范围通常是 0-200+，需要转换为 0-1 范围用于水球图
 */
const userGrowthLastMonth = computed(() => {
  const growth = parseFloat(reportStore.reportData?.userGrowthLastMonth || 0)
  // 将百分比转换为 0-1 范围，假设最大为 200%
  return Math.min(growth / 100, 2) / 2
})

/**
 * 根据值获取颜色
 * 根据数值大小返回对应的颜色
 * @param {number} value - 数值（0-1）
 * @returns {string} 颜色值
 */
const getColorByValue = (value) => {
  for (const { max, color } of COLOR_RANGES) {
    if (value <= max) return color
  }
  return DEFAULT_COLOR
}

/**
 * 格式化百分比
 * 将 0-1 的数值转换为百分比字符串
 * @param {number} value - 数值（0-1）
 * @returns {string} 百分比字符串（如：64.0%）
 */
const formatPercent = (value) => {
  return `${(value * 100).toFixed(1)}%`
}

// ==================== 图表配置 ====================
/**
 * ECharts 水球图配置
 * 使用计算属性确保配置对象稳定更新
 */
const option = computed(() => {
  const value = userGrowthLastMonth.value

  return {
    series: [
      {
        type: 'custom',
        coordinateSystem: 'none',
        renderItem: 'liquidFill',
        data: [value],
        itemPayload: {
          radius: '100%',
          label: {
            formatter: (v) => formatPercent(v.data),
            fontSize: 36,
            color: '#999',
            fontWeight: 'normal',
            position: ['50%', '50%'],
            insideColor: '#fff',
          },
          outline: {
            itemStyle: {
              borderColor: '#aaa4a4',
              borderWidth: 1,
              color: 'none',
              shadowBlur: 0,
              shadowColor: '#fff',
            },
            borderDistance: 0,
          },
          backgroundStyle: {
            color: '#fff',
          },
          itemStyle: {
            shadowBlur: 0,
            shadowColor: '#fff',
          },
          amplitude: 18,
          color: [getColorByValue(value)],
        },
      },
    ],
  }
})
</script>
