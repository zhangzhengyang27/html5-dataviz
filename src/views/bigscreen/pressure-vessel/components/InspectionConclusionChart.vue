<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null

const xData = [
  '安徽省特检院',
  '淮南市特检中心',
  '芜湖市特检中心',
  '滁州市特检中心',
  '宣城市特检中心',
  '铜陵市特检中心',
  '阜阳市特检中心',
  '安庆市特检中心',
  '马鞍山市特检中心',
  '淮北市特检中心',
  '蚌埠市特检中心',
  '黄山市特检中心',
  '六安市特检中心',
  '池州市特检中心',
  '宿州市特检中心',
  '安徽省特检院巢湖分院',
  '安徽省特检院亳州检测部',
]

const legendData = ['1 级', '2 级', '3 级', '4 级', '合格', '监督运行', '其他', '允许使用']

const dataMap: Record<string, number[]> = {
  '1 级': [0, 0, 90, 671, 0, 0, 0, 1307, 1328, 0, 0, 458, 0, 0, 0, 0, 174],
  '2 级': [2665, 3785, 2335, 1800, 923, 427, 938, 571, 1636, 753, 1538, 1447, 0, 320, 0, 808, 271],
  '3 级': [2577, 0, 1, 638, 725, 2, 1, 1, 0, 1, 2, 692, 1, 413, 578, 710, 651],
  '4 级': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 42, 0, 0, 0, 0, 0, 0],
  合格: [
    46069, 6691, 5969, 2580, 6248, 5806, 1815, 3537, 3123, 5279, 4235, 4206, 4540, 2494, 2458, 2822,
    846,
  ],
  监督运行: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 186, 0, 332, 0, 0],
  其他: [
    6188, 3180, 4644, 8781, 5586, 3961, 6700, 4793, 2192, 1409, 1951, 1083, 1482, 3537, 990, 944,
    926,
  ],
  允许使用: [1189, 219, 0, 0, 347, 443, 576, 0, 1407, 878, 0, 0, 263, 354, 934, 45, 0],
}

const colors = [
  'rgba(58,95,205,1)',
  'rgba(0,191,183,1)',
  'rgba(255,193,193,1)',
  'rgba(186,85,211,1)',
  'rgba(255,185,15,1)',
  'rgba(252,230,48,1)',
  'rgba(255,144,128,1)',
  'rgba(255,106,106,1)',
]

let handleResize: (() => void) | null = null

onMounted(() => {
  setTimeout(() => {
    if (!chartRef.value) return
    chartInstance = echarts.init(chartRef.value)

    const series = legendData.map((name, i) => ({
      name,
      type: 'bar' as const,
      itemStyle: {
        color: colors[i],
        label: {
          show: true,
          textStyle: { color: '#fff' },
          position: 'top',
          formatter: (p: { value: number }) => (p.value > 0 ? String(p.value) : ''),
        },
      },
      data: dataMap[name],
    }))

    const option: echarts.EChartsCoreOption = {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const p = params as Array<{
            name: string
            seriesName: string
            data: number
            marker: string
          }>
          const indexX = xData.indexOf(p[0].name)
          const sum = legendData.reduce((acc, key) => acc + dataMap[key][indexX], 0)
          let displayString = '检验单位：' + p[0].name
          for (const item of p) {
            displayString += `<br/>${item.marker}${item.seriesName}:数量：${item.data}，占比：${((item.data / sum) * 100).toFixed(2)}%，总数:${sum}`
          }
          return displayString
        },
      },
      grid: {
        left: 80,
        borderWidth: 0,
        top: 40,
        bottom: 60,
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
        offset: 0,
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
          bottom: 10,
          start: 0,
          end: 2,
          handleIcon:
            'path://M306.1,413c0,2.2-1.8,4-4,4h-59.8c-2.2,0-4-1.8-4-4V200.8c0-2.2,1.8-4,4-4h59.8c2.2,0,4,1.8,4,4V413z',
          handleSize: '104%',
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
