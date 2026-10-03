<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null

const xData = [
  '1994',
  '1995',
  '1996',
  '1998',
  '1999',
  '2000',
  '2001',
  '2002',
  '2003',
  '2004',
  '2005',
  '2006',
  '2007',
  '2008',
  '2009',
  '2010',
  '2011',
  '2012',
  '2013',
  '2014',
]

const dataMap: Record<string, number[]> = {
  '1 级': [30, 55, 46, 40, 70, 94, 118, 181, 253, 318, 540, 517, 503, 459, 417, 155, 72, 37, 0, 0],
  '2 级': [
    239, 230, 281, 382, 324, 341, 340, 784, 1157, 1995, 2003, 1711, 1365, 1252, 1323, 759, 394, 149,
    13, 4,
  ],
  '3 级': [
    538, 604, 584, 363, 431, 658, 745, 672, 1297, 1051, 926, 986, 990, 692, 621, 368, 183, 42, 1, 0,
  ],
  '4 级': [12, 18, 19, 13, 3, 4, 16, 32, 25, 12, 24, 26, 15, 13, 5, 5, 1, 3, 0, 0],
  '5 级': [0, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 2, 0, 0, 0, 0, 0],
  不合格: [2, 3, 0, 0, 6, 0, 0, 1, 7, 7, 7, 3, 4, 11, 9, 9, 11, 11, 1, 1],
  合格: [
    425, 621, 707, 537, 655, 874, 994, 829, 1374, 1654, 2157, 2257, 2180, 2846, 2593, 3274, 3368,
    1805, 920, 453,
  ],
  监督运行: [22, 16, 16, 12, 26, 21, 28, 12, 12, 70, 53, 29, 44, 34, 32, 81, 36, 29, 0, 1],
  其他: [
    51, 64, 69, 33, 49, 71, 69, 132, 233, 297, 454, 536, 973, 1473, 2420, 6322, 5369, 4075, 2712,
    1980,
  ],
  停止运行: [1, 2, 2, 3, 0, 2, 6, 1, 2, 4, 5, 6, 9, 4, 3, 4, 0, 1, 0, 0],
  修理后复检: [0, 0, 0, 0, 0, 0, 8, 0, 1, 2, 1, 3, 1, 1, 2, 0, 1, 0, 0, 0],
  允许使用: [
    213, 54, 42, 29, 20, 62, 121, 97, 163, 304, 778, 409, 375, 283, 431, 739, 343, 121, 54, 6,
  ],
  整改后使用: [0, 0, 0, 1, 0, 0, 0, 0, 0, 4, 3, 3, 1, 0, 0, 0, 0, 0, 0, 0],
}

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

const colors = [
  '#567',
  'rgba(0,191,183,1)',
  'rgba(255,193,193,1)',
  'rgba(186,85,211,1)',
  'rgba(255,193,193,1)',
  'rgba(252,230,48,1)',
  'rgba(255,185,15,1)',
  '#F88',
  'rgba(255,144,128,1)',
  '#900',
  '#190',
  '#099',
  '#777',
]

let handleResize: (() => void) | null = null

onMounted(() => {
  setTimeout(() => {
    if (!chartRef.value) return
    chartInstance = echarts.init(chartRef.value)

    const series = legendData.map((name, i) => ({
      name,
      type: 'line' as const,
      stack: '总量',
      symbol: 'circle',
      itemStyle: { color: colors[i] },
      data: dataMap[name],
    }))

    const option: echarts.EChartsCoreOption = {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const p = (params as Array<{ name: string }>)[0]
          const indexX = xData.indexOf(p.name)
          const sum = legendData.reduce((acc, key) => acc + dataMap[key][indexX], 0)
          let displayString = '制造年份：' + p.name
          for (const item of params as Array<{
            marker: string
            seriesName: string
            data: number
          }>) {
            displayString += `<br/>${item.marker}${item.seriesName}:数量：${item.data}，占比：${((item.data / sum) * 100).toFixed(2)}%，总数:${sum}`
          }
          return displayString
        },
      },
      grid: {
        borderWidth: 0,
        left: 80,
        bottom: 80,
        textStyle: { color: '#fff' },
      },
      xAxis: {
        type: 'category',
        axisLine: { lineStyle: { color: '#90979c' } },
        splitLine: { show: false },
        axisTick: { show: false },
        splitArea: { show: false },
        axisLabel: { textStyle: { color: '#fff', fontSize: '16' } },
        data: xData,
      },
      yAxis: {
        type: 'value',
        splitLine: { show: false },
        axisLine: { lineStyle: { color: '#90979c' } },
        axisTick: { show: false },
        axisLabel: { textStyle: { color: '#fff', fontSize: '16' } },
        splitArea: { show: false },
      },
      dataZoom: [
        {
          show: true,
          height: 10,
          xAxisIndex: [0],
          bottom: 30,
          start: 0,
          end: 100,
          handleIcon:
            'path://M306.1,413c0,2.2-1.8,4-4,4h-59.8c-2.2,0-4-1.8-4-4V200.8c0-2.2,1.8-4,4-4h59.8c2.2,0,4,1.8,4,4V413z',
          handleSize: '110%',
          handleStyle: { color: '#d3dee5' },
          textStyle: { color: '#fff' },
          borderColor: '#90979c',
        },
        {
          type: 'inside',
          show: true,
          height: 15,
          start: 1,
          end: 35,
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
