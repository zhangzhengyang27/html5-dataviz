<template>
  <v-chart class="w-full h-full" :option="chartOption" autoresize />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import * as echarts from 'echarts'
import { darkTheme } from '@/config/dashboardDark'
import type { BottomLeftData } from '@/types/datavDashboard'

const props = defineProps<{
  cdata: BottomLeftData
}>()

const chartOption = computed(() => ({
  ...darkTheme,
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(255,255,255,0.1)',
    axisPointer: {
      type: 'shadow',
      label: { show: true, backgroundColor: '#7B7DDC' },
    },
  },
  legend: {
    data: ['已贯通', '计划贯通', '贯通率'],
    textStyle: { color: '#B4B4B4' },
    top: '0%',
  },
  grid: { left: '8%', right: '4%', top: '12%', bottom: '8%', containLabel: true },
  xAxis: {
    data: props.cdata.category,
    axisLine: { lineStyle: { color: '#B4B4B4' } },
    axisTick: { show: false },
  },
  yAxis: [
    {
      splitLine: { show: false },
      axisLine: { lineStyle: { color: '#B4B4B4' } },
      axisLabel: { formatter: '{value}' },
    },
    {
      splitLine: { show: false },
      axisLine: { lineStyle: { color: '#B4B4B4' } },
      axisLabel: { formatter: '{value}' },
    },
  ],
  series: [
    {
      name: '贯通率',
      type: 'line',
      smooth: true,
      showAllSymbol: true,
      symbol: 'emptyCircle',
      symbolSize: 8,
      yAxisIndex: 1,
      itemStyle: { color: '#F02FC2' },
      data: props.cdata.rateData,
    },
    {
      name: '已贯通',
      type: 'bar',
      barWidth: 10,
      itemStyle: {
        borderRadius: 5,
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#956FD4' },
          { offset: 1, color: '#3EACE5' },
        ]),
      },
      data: props.cdata.barData,
    },
    {
      name: '计划贯通',
      type: 'bar',
      barGap: '-100%',
      barWidth: 10,
      itemStyle: {
        borderRadius: 5,
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(156,107,211,0.8)' },
          { offset: 0.2, color: 'rgba(156,107,211,0.5)' },
          { offset: 1, color: 'rgba(156,107,211,0.2)' },
        ]),
      },
      z: -12,
      data: props.cdata.lineData,
    },
  ],
}))
</script>
