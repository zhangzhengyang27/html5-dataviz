<script setup lang="ts">
import * as echarts from 'echarts'

const categories = [
  '指挥调度',
  '情报分析',
  '视频监控',
  '人员管控',
  '车辆管控',
  '事件处置',
  '巡逻防控',
  '后勤保障',
]
const values = [820, 632, 501, 434, 390, 330, 280, 210]

const option = {
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    textStyle: { color: '#FFF', fontSize: 12 },
  },
  grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
  xAxis: {
    type: 'category',
    data: categories,
    axisLabel: { color: '#aaa', fontSize: 10, rotate: 30 },
    axisLine: { lineStyle: { color: '#333' } },
  },
  yAxis: {
    type: 'value',
    axisLabel: { color: '#aaa' },
    splitLine: { lineStyle: { color: '#222' } },
  },
  series: [
    {
      type: 'bar',
      data: values,
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(0,153,255,0.9)' },
          { offset: 1, color: 'rgba(0,153,255,0.2)' },
        ]),
      },
      barWidth: '50%',
    },
  ],
}
</script>

<template>
  <v-chart class="w-full h-full" :option="option" autoresize />
</template>
