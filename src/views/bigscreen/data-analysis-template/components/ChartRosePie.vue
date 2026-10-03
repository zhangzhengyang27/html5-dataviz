<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null

function initChart() {
  if (!chartRef.value) return

  chartInstance = echarts.init(chartRef.value)

  const option: echarts.EChartsCoreOption = {
    title: {
      text: '5132',
      subtext: '总体',
      x: 'center',
      y: '40%',
      textStyle: {
        color: '#fff',
        fontSize: 22,
        lineHeight: 10,
      },
      subtextStyle: {
        color: '#90979c',
        fontSize: 16,
        lineHeight: 10,
      },
    },
    tooltip: {
      trigger: 'item',
      formatter: '{b} : {c} ({d}%)',
    },
    visualMap: {
      show: false,
      min: 500,
      max: 600,
    },
    series: [
      {
        name: '访问来源',
        type: 'pie',
        radius: ['50%', '70%'],
        center: ['50%', '50%'],
        color: ['rgb(131,249,103)', '#FBFE27', '#FE5050', '#1DB7E5'],
        data: [
          { value: 1924, name: '字段名称1' },
          { value: 1055, name: '字段名称2' },
          { value: 1532, name: '字段名称3' },
        ].sort(function (a, b) {
          return a.value - b.value
        }),
        roseType: 'radius',
        label: {
          normal: {
            formatter: ['{c|{c}万}', '{b|{b}}'].join('\n'),
            rich: {
              c: {
                color: 'rgb(241,246,104)',
                fontSize: 20,
                fontWeight: 'bold',
                lineHeight: 5,
              },
              b: {
                color: 'rgb(98,137,169)',
                fontSize: 14,
                height: 44,
              },
            },
          },
        },
        labelLine: {
          normal: {
            lineStyle: { color: 'rgb(98,137,169)' },
            smooth: 0.2,
            length: 10,
            length2: 20,
          },
        },
      },
    ],
  }

  chartInstance.setOption(option)
}

function handleResize() {
  chartInstance?.resize()
}

onMounted(() => {
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
  chartInstance = null
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
