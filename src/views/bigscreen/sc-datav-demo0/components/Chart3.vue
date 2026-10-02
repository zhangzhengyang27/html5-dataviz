<template>
  <div ref="chartRef" class="demo0-chart"></div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import * as echarts from 'echarts'
import { useRafInterval } from '../composables/useRafInterval'

const chartRef = ref<HTMLDivElement | null>(null)
let chart: echarts.ECharts | null = null

const data = [2000, 3000, 4000, 5000]
const colors = ['#91AC9A', '#6E918C']
const xData = ['Q1', 'Q2', 'Q3', 'Q4']

const tipIndex = ref(0)
const isHover = ref(false)

useRafInterval(
  () => {
    if (!chart || isHover.value) return
    chart.dispatchAction({
      type: 'showTip',
      seriesIndex: 0,
      dataIndex: tipIndex.value,
    })
    tipIndex.value = (tipIndex.value + 1) % data.length
  },
  3000,
  true
)

const initChart = () => {
  if (!chartRef.value) return

  chart = echarts.init(chartRef.value)

  chart.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(110,145,140,0.3)',
      borderColor: colors[1],
      borderWidth: 1,
      borderRadius: 8,
      textStyle: {
        color: '#fff',
        fontSize: 14,
        align: 'left',
      },
      axisPointer: {
        type: 'line',
        lineStyle: {
          width: 1,
          type: 'dotted',
          color: '#6E918C',
        },
      },
    },
    grid: {
      outerBoundsMode: 'same',
      top: '12%',
      bottom: '2%',
      left: 8,
      right: 8,
    },
    xAxis: {
      type: 'category',
      axisLine: { lineStyle: { color: 'rgba(255, 255, 255, 0.1)' } },
      axisLabel: { interval: 0, color: 'rgba(255, 255, 255, 0.6)', fontSize: 14 },
      axisTick: { show: false },
      data: xData,
    },
    yAxis: {
      type: 'value',
      splitLine: { show: false },
      axisLine: { show: false },
      axisLabel: { color: 'rgba(255, 255, 255, 0.6)', fontSize: 13 },
      axisTick: { show: false },
    },
    series: [
      {
        name: '',
        type: 'bar',
        barWidth: '40%',
        label: {
          show: true,
          position: 'top',
          color: '#fff',
          fontSize: 13,
        },
        itemStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: colors.map((color, index) => ({
              offset: index,
              color: color,
            })),
            global: false,
          },
        },
        data: data,
      },
    ],
  })
}

const handleResize = () => {
  chart?.resize()
}

const handleMouseEnter = () => {
  isHover.value = true
  chart?.dispatchAction({ type: 'hideTip' })
}

const handleMouseLeave = () => {
  isHover.value = false
}

onMounted(() => {
  initChart()
  window.addEventListener('resize', handleResize)
  chartRef.value?.addEventListener('mouseenter', handleMouseEnter)
  chartRef.value?.addEventListener('mouseleave', handleMouseLeave)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartRef.value?.removeEventListener('mouseenter', handleMouseEnter)
  chartRef.value?.removeEventListener('mouseleave', handleMouseLeave)
  chart?.dispose()
})
</script>

<style scoped>
.demo0-chart {
  width: 100%;
  height: 100%;
  min-height: 0;
}
</style>
