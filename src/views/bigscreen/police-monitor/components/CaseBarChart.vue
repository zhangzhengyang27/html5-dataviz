<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null

onMounted(() => {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)
  chart.setOption({
    tooltip: { trigger: 'axis' },
    legend: {
      data: ['总量预测', '受理量', '总量'],
      textStyle: { color: '#0089f3' },
      orient: 'vertical',
      x: 'left',
    },
    grid: { x: '27%', y: '8%', x2: '10%', y2: '25%' },
    xAxis: [
      {
        type: 'category',
        data: ['前天', '昨日', '今日', '明日'],
        splitLine: { show: false },
        axisLabel: { show: true, textStyle: { color: '#0089f3' } },
      },
    ],
    yAxis: [
      {
        type: 'value',
        min: 10,
        max: 800,
        splitLine: { show: false },
        axisLabel: { formatter: '{value} ', textStyle: { color: '#0089f3' } },
      },
      {
        type: 'value',
        axisLabel: { formatter: '{value} ' },
      },
    ],
    series: [
      {
        name: '总量预测',
        type: 'line',
        itemStyle: { normal: { color: '#03a1cb' } },
        data: [120, 200, 500, 150],
      },
      {
        name: '受理量',
        type: 'bar',
        stack: '受理量',
        barWidth: 20,
        itemStyle: { normal: { color: '#5ef8fc' } },
        data: [100, 115, 390, 130],
      },
      {
        name: '总量',
        type: 'bar',
        stack: '受理量',
        itemStyle: { normal: { color: '#fcf45e' } },
        yAxisIndex: 1,
        data: [130, 220, 260, 210],
      },
    ],
  })
})

onUnmounted(() => {
  chart?.dispose()
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
