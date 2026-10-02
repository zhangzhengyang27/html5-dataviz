<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'

const chartOptions = computed<EChartsOption>(() => ({
  title: {
    text: '今日销售额：253,089.10元',
    textStyle: {
      color: '#d3d6dd',
      fontSize: 16,
      fontWeight: 500,
    },
    left: 'center',
    top: 10,
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(19, 25, 47, 0.9)',
    borderColor: 'rgba(37, 125, 255, 0.3)',
    textStyle: { color: '#d3d6dd' },
    axisPointer: {
      type: 'shadow',
      shadowStyle: { color: 'rgba(37, 125, 255, 0.1)' },
    },
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    top: '18%',
    containLabel: true,
  },
  xAxis: {
    type: 'value',
    axisLabel: { show: false },
    axisTick: { show: false },
    axisLine: { show: false },
    splitLine: {
      lineStyle: { color: 'rgba(211, 214, 222, 0.1)' },
    },
  },
  yAxis: {
    type: 'category',
    axisLabel: { color: '#9e9e9e', fontSize: 12 },
    axisLine: { lineStyle: { color: 'rgba(211, 214, 222, 0.2)' } },
    axisTick: { lineStyle: { color: 'rgba(211, 214, 222, 0.2)' } },
    data: ['南京', '深圳', '杭州', '上海', '北京', '全国'],
  },
  series: [
    {
      name: '平台流量',
      type: 'bar',
      itemStyle: { color: '#257dff' },
      data: [68203, 73489, 79034, 204970, 231744, 630230],
    },
    {
      name: '外部流量',
      type: 'bar',
      itemStyle: { color: '#50e3c2' },
      data: [49325, 53438, 61000, 221594, 234141, 681807],
    },
  ],
}))
</script>

<template>
  <DatavPanel title="今日销售额" :border-box="DatavBorderBox" class="h-full">
    <v-chart class="w-full h-full" :option="chartOptions" autoresize />
  </DatavPanel>
</template>
