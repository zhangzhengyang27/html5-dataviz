<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'

const chartOptions = computed<EChartsOption>(() => ({
  title: {
    text: '分时访问 & 成交趋势图',
    textStyle: { color: '#d3d6dd', fontSize: 16, fontWeight: 500 },
    left: 'center',
    top: 10,
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(19, 25, 47, 0.9)',
    borderColor: 'rgba(37, 125, 255, 0.3)',
    textStyle: { color: '#d3d6dd' },
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '18%',
    top: '18%',
    containLabel: true,
  },
  legend: {
    textStyle: { color: '#9e9e9e', fontSize: 11 },
    bottom: 0,
    itemWidth: 14,
    itemHeight: 8,
    itemGap: 12,
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: ['00:00', '08:00', '16:00', '24:00'],
    axisLabel: { color: '#9e9e9e', fontSize: 12 },
    axisLine: { show: false },
    axisTick: { show: false },
  },
  yAxis: {
    type: 'value',
    axisLabel: { color: '#9e9e9e', fontSize: 12 },
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: { lineStyle: { color: 'rgba(211, 214, 222, 0.1)' } },
  },
  series: [
    {
      name: '访问量',
      type: 'line',
      smooth: true,
      itemStyle: { opacity: 0, color: '#257dff' },
      lineStyle: { color: '#257dff', width: 2 },
      data: [151, 532, 901, 344],
    },
    {
      name: '成交量',
      type: 'line',
      smooth: true,
      itemStyle: { opacity: 0, color: '#f5a623' },
      lineStyle: { color: '#f5a623', width: 2 },
      data: [320, 1732, 501, 334],
    },
    {
      name: 'KPI',
      type: 'line',
      smooth: true,
      itemStyle: { opacity: 0, color: '#ff6b6b' },
      lineStyle: { color: '#ff6b6b', width: 2, type: 'dashed' },
      data: [900, 900, 900, 900],
    },
  ],
}))
</script>

<template>
  <DatavPanel title="分时访问趋势" :border-box="DatavBorderBox" class="h-full">
    <v-chart class="w-full h-full" :option="chartOptions" autoresize />
  </DatavPanel>
</template>
