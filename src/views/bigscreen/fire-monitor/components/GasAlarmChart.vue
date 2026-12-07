<script setup lang="ts">
import * as echarts from 'echarts'

const option = {
    tooltip: {
      trigger: 'axis',
    },
    grid: {
      left: '0%',
      top: '10px',
      right: '0%',
      bottom: '4%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: ['1月', '2月', '3月', '4月', '5月', '6月'],
      axisLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
      axisLabel: { color: 'rgba(255,255,255,.6)', fontSize: 12 },
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
      axisLabel: { color: 'rgba(255,255,255,.6)', fontSize: 12 },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,.05)' } },
    },
    series: [
      {
        name: '燃气报警',
        type: 'line',
        smooth: true,
        data: [80, 120, 90, 150, 110, 180],
        lineStyle: { color: '#ff6b6b', width: 2 },
        itemStyle: { color: '#ff6b6b' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(255,107,107,0.3)' },
            { offset: 1, color: 'rgba(255,107,107,0.01)' },
          ]),
        },
      },
    ],
  }
</script>

<template>
  <div class="h-full w-full">
    <v-chart class="h-full w-full" :option="option" autoresize />
  </div>
</template>
