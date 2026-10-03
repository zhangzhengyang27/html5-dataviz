<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null

const hours = [
  '其他检验',
  '全面检验',
  '安装监检',
  '年度检验',
  '委托检验',
  '制造监检',
  '耐压试验',
  '进口监检',
]
const days = [
  '1级',
  '2级',
  '3级',
  '4级',
  '5级',
  '不合格',
  '合格',
  '监督运行',
  '其他',
  '停止运行',
  '修理后复检',
  '允许使用',
  '整改后使用',
]

const datav = [
  0, 0, 0, 0, 0, 33, 89568, 0, 561, 0, 0, 0, 0, 5031, 20530, 21337, 654, 21, 113, 13705, 3, 792, 1,
  26, 3292, 73, 0, 0, 0, 0, 0, 0, 0, 0, 52156, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1446, 940, 2081, 86, 0,
  3832, 0, 0, 0, 0, 0, 0, 1, 3918, 0, 54, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2606, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 97, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 81, 0, 0, 0, 0, 0, 0,
]

const data: [number, number, number | string][] = []
for (let z = 0; z < hours.length; z++) {
  for (let i = 0; i < days.length; i++) {
    data.push([z, i, datav[i + z * days.length]])
  }
}

const mappedData = data.map((item) => [item[0], item[1], item[2] || '-'])

let handleResize: (() => void) | null = null

onMounted(() => {
  setTimeout(() => {
    if (!chartRef.value) return
    chartInstance = echarts.init(chartRef.value)

    const option: echarts.EChartsCoreOption = {
      tooltip: {
        position: 'top',
        formatter: (params: unknown) => {
          const p = params as { value: [number, number, number | string] }
          const sum = datav.reduce((acc, val) => acc + val, 0)
          return `检验结论：${days[p.value[1]]}<br>数量：${p.value[2]}<br>占比：${((Number(p.value[2]) / sum) * 100).toFixed(2)}%，总数:${sum}`
        },
      },
      animation: false,
      grid: {
        left: '0%',
        right: '8%',
        bottom: '8%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: hours,
        axisLine: { lineStyle: { color: '#fff' } },
        axisLabel: {
          rotate: 40,
          textStyle: { color: '#fff', fontSize: 16 },
        },
        nameTextStyle: { color: '#fff', fontSize: 16 },
        splitArea: { show: true },
      },
      yAxis: {
        type: 'category',
        data: days,
        axisLine: { lineStyle: { color: '#fff' } },
        nameTextStyle: { color: '#fff', fontSize: 16 },
        axisLabel: {
          rotate: 40,
          textStyle: { color: '#fff', fontSize: 16 },
        },
        splitArea: { show: true },
      },
      visualMap: {
        min: 1,
        max: 5000,
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        bottom: '1%',
        text: ['5000', '1'],
        color: ['#dd413b', '#fec42c', '#80F1BE'],
        textStyle: { fontSize: 16, color: '#fff' },
      },
      series: [
        {
          name: 'Punch Card',
          type: 'heatmap',
          data: mappedData as [number, number, number | string][],
          label: { normal: { show: true } },
          itemStyle: {
            emphasis: {
              shadowBlur: 10,
              shadowColor: 'rgba(120, 0, 0, 0.5)',
            },
          },
        },
      ],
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
