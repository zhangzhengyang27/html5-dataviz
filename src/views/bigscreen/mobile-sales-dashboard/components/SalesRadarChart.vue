<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'

const chartOptions = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'item',
    backgroundColor: 'rgba(19, 25, 47, 0.9)',
    borderColor: 'rgba(37, 125, 255, 0.3)',
    textStyle: { color: '#d3d6dd' },
  },
  legend: {
    textStyle: { color: '#9e9e9e' },
    bottom: 0,
  },
  radar: {
    center: ['50%', '48%'],
    radius: '58%',
    axisName: {
      color: '#d3d6dd',
      backgroundColor: 'rgba(37, 125, 255, 0.2)',
      borderRadius: 4,
      padding: [4, 6],
      fontSize: 12,
    },
    splitArea: {
      show: true,
      areaStyle: {
        color: ['rgba(37, 125, 255, 0.05)', 'rgba(37, 125, 255, 0.1)'],
      },
    },
    splitLine: { lineStyle: { color: 'rgba(211, 214, 222, 0.1)' } },
    axisLine: { lineStyle: { color: 'rgba(211, 214, 222, 0.2)' } },
    indicator: [
      { name: '订单量', max: 6500 },
      { name: '骑手量', max: 16000 },
      { name: '访问量', max: 30000 },
      { name: '客服', max: 38000 },
      { name: '配送', max: 52000 },
      { name: '热度', max: 25000 },
    ],
  },
  series: [
    {
      name: '运营指标',
      type: 'radar',
      itemStyle: { opacity: 0.8 },
      areaStyle: { opacity: 0.3 },
      data: [
        {
          value: [4300, 10000, 28000, 35000, 50000, 19000],
          name: '预期',
          itemStyle: { color: '#257dff' },
          areaStyle: { color: 'rgba(37, 125, 255, 0.3)' },
        },
        {
          value: [5000, 14000, 28000, 31000, 42000, 21000],
          name: '实际',
          itemStyle: { color: '#f5a623' },
          areaStyle: { color: 'rgba(245, 166, 35, 0.3)' },
        },
      ],
    },
  ],
  media: [
    {
      query: { maxWidth: 640 },
      option: {
        legend: {
          orient: 'vertical',
          right: 0,
          top: 'center',
          itemWidth: 12,
          itemHeight: 8,
          itemGap: 8,
          textStyle: { color: '#9e9e9e', fontSize: 10 },
        },
        radar: {
          center: ['42%', '52%'],
          radius: '55%',
          axisName: {
            color: '#d3d6dd',
            backgroundColor: 'rgba(37, 125, 255, 0.2)',
            borderRadius: 4,
            padding: [2, 4],
            fontSize: 10,
          },
        },
      },
    },
  ],
}))
</script>

<template>
  <DatavPanel title="运营指标" :border-box="DatavBorderBox" class="h-full">
    <v-chart class="w-full h-full" :option="chartOptions" autoresize />
  </DatavPanel>
</template>
