<template>
  <v-chart class="w-full h-full" :option="chartOption" autoresize />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import * as echarts from 'echarts'
import { darkTheme } from '@/config/dashboardDark'
import type { BottomRightData } from '@/types/datavDashboard'

const props = defineProps<{
  cdata: BottomRightData
}>()

const colorList = {
  linearYtoG: new echarts.graphic.LinearGradient(0, 0, 1, 1, [
    { offset: 0, color: '#f5b44d' },
    { offset: 1, color: '#28f8de' },
  ]),
  linearGtoB: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
    { offset: 0, color: '#43dfa2' },
    { offset: 1, color: '#28f8de' },
  ]),
  linearBtoG: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
    { offset: 0, color: '#1c98e8' },
    { offset: 1, color: '#28f8de' },
  ]),
  areaBtoG: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: 'rgba(35,184,210,.2)' },
    { offset: 1, color: 'rgba(35,184,210,0)' },
  ]),
}

const chartOption = computed(() => ({
  ...darkTheme,
  title: {
    text: '',
    textStyle: { color: '#D3D6DD', fontSize: 24, fontWeight: 'normal' },
    subtext: `${props.cdata.year}/${props.cdata.weekCategory[6] ?? ''}`,
    subtextStyle: { color: '#fff', fontSize: 16 },
    top: 10,
    left: 40,
  },
  legend: {
    top: 10,
    left: 200,
    orient: 'vertical',
    itemGap: 15,
    itemWidth: 12,
    itemHeight: 12,
    data: ['平均指标', '我的指标'],
    textStyle: { color: '#fff', fontSize: 14 },
  },
  tooltip: { trigger: 'item' },
  radar: {
    center: ['70%', '25%'],
    radius: '35%',
    axisName: { color: '#fff' },
    splitNumber: 8,
    axisLine: { lineStyle: { color: colorList.linearYtoG, opacity: 0.6 } },
    splitLine: { lineStyle: { color: colorList.linearYtoG, opacity: 0.6 } },
    splitArea: {
      areaStyle: {
        color: '#fff',
        opacity: 0.1,
        shadowBlur: 25,
        shadowColor: '#000',
        shadowOffsetX: 0,
        shadowOffsetY: 5,
      },
    },
    indicator: [
      { name: '服务态度', max: props.cdata.maxData },
      { name: '产品质量', max: 10 },
      { name: '任务效率', max: 12 },
      { name: '售后保障', max: 3.5 },
    ],
  },
  grid: { left: 60, right: 60, bottom: 30, top: '55%' },
  xAxis: {
    type: 'category',
    axisLine: true,
    axisLabel: { color: 'rgba(255,255,255,.8)', fontSize: 12 },
    data: props.cdata.weekCategory,
  },
  yAxis: {
    name: '工单',
    nameLocation: 'end',
    nameGap: 24,
    nameTextStyle: { color: 'rgba(255,255,255,.5)', fontSize: 14 },
    max: props.cdata.maxData,
    splitNumber: 4,
    axisLine: { lineStyle: { opacity: 0 } },
    splitLine: { show: true, lineStyle: { color: '#fff', opacity: 0.1 } },
    axisLabel: { color: 'rgba(255,255,255,.8)', fontSize: 12 },
  },
  series: [
    {
      type: 'radar',
      symbolSize: 0,
      data: [
        {
          value: props.cdata.radarDataAvg[6] ?? [],
          name: '平均指标',
          itemStyle: { color: '#f8d351' },
          lineStyle: { opacity: 0 },
          areaStyle: {
            color: '#f8d351',
            shadowBlur: 25,
            shadowColor: 'rgba(248,211,81,.3)',
            shadowOffsetX: 0,
            shadowOffsetY: -10,
            opacity: 1,
          },
        },
        {
          value: props.cdata.radarData[6] ?? [],
          name: '我的指标',
          itemStyle: { color: '#43dfa2' },
          lineStyle: { opacity: 0 },
          areaStyle: {
            color: colorList.linearGtoB,
            shadowBlur: 15,
            shadowColor: 'rgba(0,0,0,.2)',
            shadowOffsetX: 0,
            shadowOffsetY: 5,
            opacity: 0.8,
          },
        },
      ],
    },
    {
      type: 'line',
      smooth: true,
      symbol: 'emptyCircle',
      symbolSize: 8,
      itemStyle: { color: '#fff' },
      lineStyle: { color: colorList.linearBtoG, width: 3 },
      areaStyle: { color: colorList.areaBtoG },
      data: props.cdata.weekLineData,
      markLine: {
        silent: true,
        data: [{ type: 'average', name: '平均值' }],
        precision: 0,
        label: { formatter: '平均值: \n {c}' },
        lineStyle: { color: 'rgba(248,211,81,.7)' },
      },
    },
    {
      type: 'bar',
      itemStyle: { color: '#000', opacity: 0 },
      silent: true,
      barWidth: '50%',
      data: props.cdata.weekMaxData,
      animation: false,
    },
  ],
}))
</script>
