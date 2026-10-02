<template>
  <v-chart class="w-full h-[200px]" :option="chartOption" autoresize />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { darkTheme } from '@/config/dashboardDark'
import type { RadarChartData } from '@/types/datavDashboard'

const props = defineProps<{
  cdata: RadarChartData
}>()

const lineStyle = {
  width: 1,
  opacity: 0.5,
}

const chartOption = computed(() => ({
  ...darkTheme,
  radar: {
    indicator: props.cdata.indicatorData,
    shape: 'circle',
    splitNumber: 5,
    radius: ['0%', '65%'],
    axisName: { color: 'rgb(238, 197, 102)' },
    splitLine: {
      lineStyle: {
        color: [
          'rgba(238, 197, 102, 0.1)',
          'rgba(238, 197, 102, 0.2)',
          'rgba(238, 197, 102, 0.4)',
          'rgba(238, 197, 102, 0.6)',
          'rgba(238, 197, 102, 0.8)',
          'rgba(238, 197, 102, 1)',
        ].reverse(),
      },
    },
    splitArea: { show: false },
    axisLine: {
      lineStyle: { color: 'rgba(238, 197, 102, 0.5)' },
    },
  },
  series: [
    {
      name: '北京',
      type: 'radar',
      lineStyle,
      data: props.cdata.dataBJ,
      symbol: 'none',
      itemStyle: { color: '#F9713C' },
      areaStyle: { opacity: 0.1 },
    },
    {
      name: '上海',
      type: 'radar',
      lineStyle,
      data: props.cdata.dataSH,
      symbol: 'none',
      itemStyle: { color: '#B3E4A1' },
      areaStyle: { opacity: 0.05 },
    },
    {
      name: '广州',
      type: 'radar',
      lineStyle,
      data: props.cdata.dataGZ,
      symbol: 'none',
      itemStyle: { color: 'rgb(238, 197, 102)' },
      areaStyle: { opacity: 0.05 },
    },
  ],
}))
</script>
