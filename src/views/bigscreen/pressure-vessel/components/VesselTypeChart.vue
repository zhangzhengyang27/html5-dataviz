<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null

const yData = [
  '压力容器',
  '第一类压力容器',
  '第二类压力容器',
  '固定式压力容器',
  '第三类压力容器',
  '汽车罐车',
  '旧目录压力容器',
  '移动式压力容器',
  '医用氧舱',
  '长管拖车',
  '铁路罐车',
  '超高压容器',
  '氧舱',
  '无缝气瓶',
  '特种气瓶',
  '罐式集装箱',
  '焊接气瓶',
  '气瓶',
]

const legendData = [
  '1 级',
  '2 级',
  '3 级',
  '4 级',
  '5 级',
  '不合格',
  '合格',
  '监督运行',
  '其他',
  '停止运行',
  '修理后复检',
  '允许使用',
  '整改后使用',
]

const dataMap: Record<string, number[]> = {
  '1 级': [778, 1615, 430, 1228, 405, 166, 332, 48, 0, 0, 5, 22, 0, 0, 0, 2, 0, 0],
  '2 级': [3575, 7708, 3143, 3199, 1729, 276, 708, 72, 0, 6, 45, 59, 0, 0, 2, 8, 0, 0],
  '3 级': [3343, 7698, 3257, 4074, 1728, 5, 1128, 12, 0, 0, 0, 92, 0, 0, 0, 0, 0, 0],
  '4 级': [39, 226, 164, 124, 40, 0, 58, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0],
  '5 级': [0, 12, 5, 2, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  不合格: [28, 71, 19, 15, 12, 3, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  合格: [69152, 15776, 6867, 6660, 6051, 2530, 568, 494, 260, 120, 117, 59, 38, 7, 7, 7, 4, 1],
  监督运行: [219, 288, 88, 174, 168, 2, 2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0],
  其他: [
    10735, 10198, 5300, 6123, 1540, 1291, 20449, 258, 188, 278, 182, 3, 11, 1, 834, 9, 32, 915,
  ],
  停止运行: [26, 23, 17, 3, 16, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  修理后复检: [0, 0, 0, 0, 0, 26, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  允许使用: [274, 1285, 832, 628, 486, 2915, 61, 283, 50, 264, 36, 3, 4, 0, 0, 3, 0, 0],
  整改后使用: [11, 0, 0, 0, 0, 24, 0, 0, 37, 0, 1, 0, 0, 0, 0, 0, 0, 0],
}

const colors = [
  '#7E47FF',
  '#FD5916',
  '#01A4F7',
  '#2EDDCD',
  '#aedd9f',
  '#ddaf5a',
  '#29dd26',
  '#ddba30',
  '#8ea5dd',
  '#dd69b7',
  '#d6ddb5',
  '#99cbdd',
  '#965ddd',
]

let handleResize: (() => void) | null = null

onMounted(() => {
  setTimeout(() => {
    if (!chartRef.value) return
    chartInstance = echarts.init(chartRef.value)

    const series = legendData.map((name, i) => ({
      type: 'bar' as const,
      name,
      stack: '2',
      barWidth: 10,
      itemStyle: {
        color: colors[i],
      },
      data: dataMap[name],
    }))

    const option: echarts.EChartsCoreOption = {
      tooltip: {
        show: true,
        backgroundColor: '#fff',
        borderColor: '#ddd',
        borderWidth: 1,
        textStyle: { color: '#3c3c3c', fontSize: 16 },
        formatter: (params: unknown) => {
          const p = (params as Array<{ name: string; seriesName: string; data: number }>)[0]
          const indexX = yData.indexOf(p.name)
          const sum = legendData.reduce((acc, key) => acc + dataMap[key][indexX], 0)
          const item = (params as Array<{ seriesName: string; data: number }>)[0]
          return `${p.name}<br>结论：${item.seriesName}<br>数量：${item.data}<br>占比：${((item.data / sum) * 100).toFixed(2)}%，总数:${sum}`
        },
        extraCssText: 'box-shadow: 0 0 5px rgba(0, 0, 0, 0.1)',
      },
      grid: {
        containLabel: true,
        left: 0,
        right: 15,
        bottom: 30,
      },
      xAxis: {
        axisLabel: { show: false },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
      },
      yAxis: [
        {
          data: yData,
          axisLabel: { fontSize: 16, color: '#fff' },
          axisLine: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
        },
        {
          show: false,
          data: yData,
          axisLine: { show: false },
        },
      ],
      series,
    }

    chartInstance.setOption(option)

    handleResize = () => chartInstance?.resize()
    window.addEventListener('resize', handleResize)
  }, 100)
})

onUnmounted(() => {
  if (handleResize) {
    window.removeEventListener('resize', handleResize)
  }
  chartInstance?.dispose()
  chartInstance = null
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
