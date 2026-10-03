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
      backgroundColor: 'rgba(11, 23, 59)',
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow',
        },
        formatter: function (list: unknown) {
          const l = list as Array<{ name: string; seriesName: string; data: number }>
          let msg = ''
          for (const i in l) {
            if (i == '0') {
              msg += l[i].name + '<br>'
            }
            msg += l[i].seriesName + '：' + l[i].data + '万元<br>'
            if (
              Number(i) > 0 &&
              l[i].seriesName == '不可用余额' &&
              l[Number(i) - 1].seriesName == '可用余额'
            ) {
              msg += '总存款余额' + '：' + (l[i].data + l[Number(i) - 1].data) + '万元<br>'
            }
            if (
              Number(i) > 0 &&
              l[i].seriesName == '支出' &&
              l[Number(i) - 1].seriesName == '收入'
            ) {
              msg += '净收入' + '：' + (l[Number(i) - 1].data - l[i].data) + '万元<br>'
            }
          }
          return msg
        },
      },
      legend: {
        textStyle: {
          color: '#fff',
        },
        data: ['可用余额', '不可用余额', '收入', '支出'],
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        axisLine: {
          lineStyle: {
            color: '#808eb7',
            width: 2,
          },
        },
        data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      },
      yAxis: {
        axisLine: {
          lineStyle: {
            color: '#808eb7',
            width: 2,
          },
        },
        splitLine: {
          lineStyle: {
            color: '#AAAAAA56',
          },
        },
      },
      series: [
        {
          name: '可用余额',
          type: 'bar',
          stack: '余额',
          barMaxWidth: 30,
          data: [120, 132, 101, 134, 90, 230, 210],
          itemStyle: {
            normal: {
              color: new echarts.graphic.LinearGradient(
                0,
                1,
                0,
                0,
                [
                  { offset: 1, color: '#00ffff' },
                  { offset: 0, color: '#3893e5' },
                ],
                false
              ),
            },
          },
        },
        {
          name: '不可用余额',
          type: 'bar',
          stack: '余额',
          barMaxWidth: 30,
          data: [220, 182, 191, 234, 290, 330, 310],
          itemStyle: {
            normal: {
              color: new echarts.graphic.LinearGradient(
                0,
                1,
                0,
                0,
                [
                  { offset: 1, color: '#bab3bd69' },
                  { offset: 0, color: '#bab3bd69' },
                ],
                false
              ),
            },
          },
        },
        {
          name: '收入',
          data: [220, 453, 301, 354, 290, 330, 320],
          type: 'line',
          itemStyle: {
            normal: {
              color: '#0088D4',
            },
          },
        },
        {
          name: '支出',
          data: [213, 356, 123, 225, 78, 123, 354],
          type: 'line',
          itemStyle: {
            normal: {
              color: '#DB3233',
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
