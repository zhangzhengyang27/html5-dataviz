<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null
let handleResize: (() => void) | null = null

onMounted(() => {
  setTimeout(() => {
    if (!chartRef.value) return
    chartInstance = echarts.init(chartRef.value)

    const option: echarts.EChartsCoreOption = {
      grid: {
        top: '0',
        containLabel: true,
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'none',
        },
        formatter: function (params: unknown) {
          const p = params as Array<{ name: string; seriesName: string; value: number }>
          return (
            p[0].name +
            '<br/>' +
            "<span style='display:inline-block;margin-right:5px;border-radius:10px;width:9px;height:9px;background-color:rgba(36,207,233,0.9)'></span>" +
            p[0].seriesName +
            ' : ' +
            p[0].value +
            ' %<br/>'
          )
        },
      },
      xAxis: {
        show: false,
        type: 'value',
      },
      yAxis: [
        {
          type: 'category',
          inverse: true,
          axisLabel: {
            show: true,
            textStyle: {
              color: '#fff',
              fontSize: 14,
            },
          },
          splitLine: {
            show: false,
          },
          axisTick: {
            show: false,
          },
          axisLine: {
            show: false,
          },
          data: ['儿童用品', '韩流服饰', '化妆品', '美味小吃', '老人用品', '美妆用品'],
        },
        {
          type: 'category',
          inverse: true,
          axisTick: { show: false },
          axisLine: { show: false },
          show: true,
          axisLabel: {
            textStyle: {
              color: '#0cfcfc',
              fontSize: 14,
            },
            formatter: function (value: number) {
              return value.toLocaleString() + '%'
            },
          },
          data: [84.2, 62.1, 78.6, 89.2, 67.3, 78.6],
        },
      ],
      series: [
        {
          name: '投诉数',
          type: 'bar',
          zlevel: 1,
          itemStyle: {
            normal: {
              barBorderRadius: 30,
              color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: 'rgb(7,182,208,1)' },
                { offset: 1, color: 'rgb(6,120,207,1)' },
              ]),
            },
          },
          barWidth: 20,
          data: [84.2, 62.1, 78.6, 89.2, 67.3, 78.6],
        },
        {
          name: '背景',
          type: 'bar',
          barWidth: 20,
          barGap: '-100%',
          data: [100, 100, 100, 100, 100, 100],
          itemStyle: {
            normal: {
              color: 'rgba(24,31,68,1)',
              barBorderRadius: 30,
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
