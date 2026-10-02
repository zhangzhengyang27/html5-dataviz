<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null

const themeColor = ['#F35331', '#2499F8', '#3DF098', '#33B734']

function generateData() {
  const planData1: number[] = []
  const planData2: number[] = []
  const xAxis: string[] = []
  for (let i = 1; i <= 12; i++) {
    xAxis.push(i + '月')
    planData1.push(Math.round(Math.random() * 100))
    planData2.push(Math.round(Math.random() * 100))
  }
  return { planData1, planData2, xAxis }
}

onMounted(() => {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)

  const { planData1, planData2, xAxis } = generateData()

  const option = {
    xAxis: {
      data: xAxis,
      axisLabel: {
        textStyle: {
          color: '#B7E1FF',
          fontSize: 10,
        },
      },
      axisLine: {
        lineStyle: {
          color: '#09F',
        },
      },
      axisTick: {
        lineStyle: {
          color: '#09F',
        },
      },
    },
    yAxis: {
      inverse: false,
      splitArea: { show: false },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        textStyle: {
          color: '#B7E1FF',
          fontSize: 10,
        },
      },
      splitLine: {
        lineStyle: {
          color: '#09F',
        },
      },
    },
    tooltip: {
      trigger: 'axis',
      textStyle: {
        color: '#FFF',
        fontSize: 12,
      },
    },
    grid: {
      left: 50,
      top: 10,
      right: 10,
      bottom: 20,
    },
    legend: {
      show: false,
      top: 'bottom',
      textStyle: {
        color: '#F00',
        fontSize: 10,
      },
      data: ['计划完成数', '实际完成数'],
    },
    series: [
      {
        name: '计划完成数',
        type: 'bar',
        itemStyle: {
          normal: { color: themeColor[1] },
          emphasis: { color: themeColor[2] },
        },
        barWidth: 16,
        data: planData1,
      },
      {
        name: '实际完成数',
        type: 'line',
        itemStyle: {
          normal: {
            color: '#F90',
            label: {
              show: true,
              position: 'top',
              textStyle: {
                color: '#CCC',
                fontSize: 10,
              },
            },
            lineStyle: {
              color: '#F90',
              width: 2,
            },
          },
          emphasis: {
            color: '#FF0',
          },
        },
        symbolSize: 8,
        data: planData2,
      },
    ],
  }

  chart.setOption(option)
})

onUnmounted(() => {
  chart?.dispose()
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
