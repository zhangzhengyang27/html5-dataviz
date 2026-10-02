<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null

onMounted(() => {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)
  chart.setOption({
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b} : {c} ({d}%)',
    },
    legend: {
      textStyle: { color: '#0089f3' },
      orient: 'vertical',
      x: 'left',
      data: ['案件NO01', '案件NO02', '案件NO03'],
    },
    color: ['#f54100', '#3953ed', '#34d5fc'],
    series: [
      {
        name: '案件NO01',
        type: 'pie',
        radius: ['50%', '80%'],
        itemStyle: {
          normal: {
            label: { show: false },
            labelLine: { show: false },
          },
          emphasis: {
            label: {
              show: true,
              position: 'center',
              textStyle: {
                fontSize: '13',
                fontWeight: 'bold',
                color: '#0089f3',
              },
            },
          },
        },
        data: [
          { value: 335, name: '案件NO01' },
          { value: 310, name: '案件NO02' },
          { value: 234, name: '案件NO03' },
        ],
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
