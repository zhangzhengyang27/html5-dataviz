<!--
  日程日历热力图组件 (ScheduleView Component)
  功能：展示日历热力图，可视化显示每日数据（如步数、订单量等）
  特点：
    - 使用 ECharts 日历坐标系展示日期数据
    - 支持散点图和动态散点图两种展示方式
    - 显示前 12 个最高值数据点，带有动画效果
    - 深色背景设计，适合数据可视化大屏
    - 包含顶部和底部的装饰性背景条
-->
<template>
  <div class="relative flex w-full h-full bg-[rgb(48,48,48)] py-5 box-border">
    <!-- 日历图表 -->
    <v-chart v-if="options" class="w-full h-full" :option="options" />

    <!-- 顶部装饰背景条 -->
    <div class="absolute top-0 left-0 w-full h-5 bg-[rgb(72,122,72)]" />

    <!-- 底部装饰背景条 -->
    <div class="absolute bottom-0 left-0 w-full h-5 bg-[rgb(72,122,72)]" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import * as echarts from 'echarts'

/** ECharts 图表配置 */
const options = ref(null)

/**
 * 生成虚拟数据
 * @param {string|number} year - 年份，默认为 '2020'
 * @returns {Array} 日期和数值的数据数组，格式：[[日期字符串, 数值], ...]
 */
const getVirtualData = (year) => {
  const yearStr = year || '2020'
  const date = +echarts.number.parseDate(yearStr + '-06-01')
  const end = +echarts.number.parseDate(+yearStr + 1 + '-12-31')
  const dayTime = 3600 * 24 * 1000
  const data = []
  for (let time = date; time < end; time += dayTime) {
    data.push([echarts.format.formatTime('yyyy-MM-dd', time), Math.floor(Math.random() * 10000)])
  }
  return data
}

/**
 * 创建图表配置
 * @param {Array} data - 日历数据数组
 * @returns {Object} ECharts 配置对象
 */
const createOption = (data) => {
  return {
    calendar: [
      {
        top: 30,
        left: 80,
        right: 40,
        bottom: 10,
        range: ['2020-06-01', '2020-12-31'],
        splitLine: {
          show: true,
          lineStyle: {
            color: 'rgb(127, 127, 127)',
          },
        },
        yearLabel: { show: false },
        dayLabel: {
          color: 'rgb(127, 127, 127)',
          fontSize: 18,
        },
        monthLabel: {
          color: 'rgb(127, 127, 127)',
          fontSize: 18,
        },
        itemStyle: {
          color: 'rgb(48, 48, 48)',
          borderWidth: 1,
          borderColor: 'rgb(48, 48, 48)',
        },
      },
    ],
    series: [
      {
        name: '步数',
        type: 'scatter',
        coordinateSystem: 'calendar',
        data: data,
        symbolSize: (val) => val[1] / 600,
        itemStyle: {
          color: 'rgb(208,248,138)',
        },
      },
      {
        name: 'Top 12',
        type: 'effectScatter',
        coordinateSystem: 'calendar',
        data: data.sort((a, b) => b[1] - a[1]).slice(0, 12),
        symbolSize: (val) => val[1] / 500,
        showEffectOn: 'render',
        rippleEffect: {
          brushType: 'stroke',
        },
        hoverAnimation: true,
        itemStyle: {
          color: 'rgb(208,248,138)',
          shadowBlur: 10,
          shadowColor: '#333',
        },
        zlevel: 1,
      },
    ],
  }
}

/**
 * 初始化图表
 */
const initChart = () => {
  const data = getVirtualData(2020)
  options.value = createOption(data)
}

onMounted(() => {
  initChart()
})
</script>
