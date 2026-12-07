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
      tooltip: {
        trigger: 'axis',
      },
      legend: {
        y: 'bottom',
        backgroundColor: 'rgba(0,0,0,0)',
        borderColor: '#ccc',
        borderWidth: 0,
        padding: 5,
        itemGap: 10,
        itemWidth: 20,
        itemHeight: 14,
        textStyle: {
          color: '#fff',
          fontSize: 14,
        },
        data: ['2018', '2019'],
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true,
      },
      toolbox: {
        feature: {
          saveAsImage: {},
        },
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: [
          '12201',
          '12202',
          '12203',
          '12204',
          '12301',
          '12302',
          '12303',
          '12304',
          '12401',
          '12402',
          '12403',
          '12404',
        ],
          axisLabel: {
          interval: 0,
          textStyle: {
            // 原 demo 浅底深色未适配，深色底上不可见（2026-12 审计修正）
            color: '#a8aab0',
            fontStyle: 'normal',
            fontFamily: '微软雅黑',
            fontSize: 12,
          },
          formatter: function (params: string) {
            let newParamsName = ''
            const paramsNameNumber = params.length
            const provideNumber = 4
            const rowNumber = Math.ceil(paramsNameNumber / provideNumber)
            if (paramsNameNumber > provideNumber) {
              for (let p = 0; p < rowNumber; p++) {
                const start = p * provideNumber
                const end = start + provideNumber
                if (p == rowNumber - 1) {
                  newParamsName += params.substring(start, paramsNameNumber)
                } else {
                  newParamsName += params.substring(start, end) + '\n'
                }
              }
            } else {
              newParamsName = params
            }
            return newParamsName
          },
        },
        axisTick: {
          show: false,
        },
      },
      yAxis: [
        {
          type: 'value',
          splitNumber: 5,
          axisLabel: {
            textStyle: {
              color: '#a8aab0',
              fontStyle: 'normal',
              fontFamily: '微软雅黑',
              fontSize: 12,
            },
          },
          axisLine: {
            show: false,
          },
          axisTick: {
            show: false,
          },
          splitLine: {
            show: true,
            lineStyle: {
              // 原 demo 亮灰在深底上刺眼（2026-12 审计修正）
              color: 'rgba(211, 214, 222, 0.15)',
            },
          },
        },
      ],
      series: [
        {
          name: '2018',
          type: 'line',
          smooth: true,
          itemStyle: {
            normal: {
              color: '#3A84FF',
              lineStyle: {
                color: '#3A84FF',
                width: 1,
              },
              areaStyle: {
                color: new echarts.graphic.LinearGradient(0, 1, 0, 0, [
                  { offset: 0, color: 'rgba(58,132,255,0)' },
                  { offset: 1, color: 'rgba(58,132,255,0.35)' },
                ]),
              },
            },
          },
          data: [1, 2, 3, 3, 5, 6, 5, 3, 6, 5, 5, 4],
        },
        {
          name: '2019',
          type: 'line',
          smooth: true,
          itemStyle: {
            normal: {
              color: 'rgba(255,80,124,1)',
              lineStyle: {
                color: 'rgba(255,80,124,1)',
                width: 1,
              },
              areaStyle: {
                color: new echarts.graphic.LinearGradient(0, 1, 0, 0, [
                  { offset: 0, color: 'rgba(255,80,124,0)' },
                  { offset: 1, color: 'rgba(255,80,124,0.35)' },
                ]),
              },
            },
          },
          data: [9, 5, 7, 8, 6, 7, 8, 7, 7, 6, 8, 6],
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
