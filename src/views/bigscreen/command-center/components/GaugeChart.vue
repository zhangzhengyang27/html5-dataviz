<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps<{
  name: string
  value: number
}>()

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null

const themeColor = ['#F35331', '#2499F8', '#3DF098', '#33B734']

function getOption(name: string, value: number): echarts.EChartsCoreOption {
  return {
    title: { text: '' },
    tooltip: {
      formatter: '{a} <br/>{b} : {c}%',
    },
    series: [
      {
        type: 'gauge',
        axisLine: {
          lineStyle: {
            color: [
              [0.2, themeColor[0]],
              [0.8, themeColor[1]],
              [1, themeColor[2]],
            ],
            width: 8,
          },
        },
        splitLine: {
          show: true,
          length: 8,
          lineStyle: {
            color: '#28292D',
            width: 1,
          },
        },
        axisTick: {
          show: false,
          lineStyle: {
            color: 'auto',
            width: 1,
          },
          length: 12,
        },
        axisLabel: {
          color: '#FFF',
          fontSize: 8,
          fontFamily: 'Verdana, Geneva, sans-serif',
        },
        title: {
          textStyle: {
            fontWeight: 'bolder',
            fontSize: 10,
            color: '#FFF',
          },
          offsetCenter: [0, '30%'],
        },
        pointer: {
          width: 3,
          color: '#F00',
          shadowColor: '#FF0',
          shadowBlur: 10,
        },
        detail: {
          show: false,
          formatter: '{value}%',
          textStyle: {
            fontFamily: 'Arial',
            color: '#000',
            fontSize: '14px',
          },
          offsetCenter: [0, '90%'],
        },
        data: [{ value, name }],
      },
    ],
  }
}

onMounted(() => {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)
  chart.setOption(getOption(props.name, props.value))
})

watch(
  () => [props.name, props.value],
  () => {
    chart?.setOption(getOption(props.name, props.value), true)
  }
)

onUnmounted(() => {
  chart?.dispose()
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
