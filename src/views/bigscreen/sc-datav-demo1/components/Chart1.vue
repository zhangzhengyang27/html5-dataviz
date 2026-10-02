<script setup lang="ts">
// @ts-nocheck
import { use } from 'echarts/core'
import { BarChart, PictorialBarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { LabelLayout } from 'echarts/features'
import { CanvasRenderer } from 'echarts/renderers'
import VChart from 'vue-echarts'
import cityData from '../data/cityData'

use([BarChart, PictorialBarChart, GridComponent, TooltipComponent, LabelLayout, CanvasRenderer])

const colors = ['#fbdf88', '#ea580c']
const citys = Object.keys(cityData)
const data = Array.from({ length: 5 }, (_, k) => ({
  name: citys[k],
  value: cityData[citys[k] as keyof typeof cityData].population,
}))

const option = {
  grid: {
    top: 0,
    bottom: 0,
    left: '8%',
    right: '12%',
  },
  xAxis: {
    show: false,
  },
  yAxis: {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      fontSize: 14,
      margin: 16,
      inside: false,
      verticalAlign: 'middle',
      color: '#000000',
      formatter: (v: string, i: number) => `{a|NO.${i + 1}} ${v}`,
      rich: {
        a: {
          color: 'rgba(0, 0, 0,0.6)',
        },
      },
    },
    data: data.map((item) => item.name),
    type: 'category',
    inverse: true,
    animationDuration: 300,
    animationDurationUpdate: 300,
  },
  series: [
    {
      type: 'bar',
      data: data.map((item) => item.value),
      realtimeSort: true,
      barWidth: 8,
      itemStyle: {
        borderRadius: 4,
        color: {
          type: 'linear',
          x: 1,
          y: 0,
          x2: 0,
          y2: 0,
          colorStops: colors.map((color, index) => ({
            offset: index,
            color,
          })),
          global: false,
        },
      },
      showBackground: true,
      backgroundStyle: {
        borderRadius: 4,
      },
      label: {
        show: true,
        color: 'rgba(0, 0, 0,0.8)',
        valueAnimation: true,
        fontSize: 16,
        fontWeight: 'bold',
      },
      labelLayout: (params: { rect: { y: number; height: number } }) => ({
        x: '100%',
        y: params.rect.y + params.rect.height / 2,
        verticalAlign: 'middle',
        align: 'right',
      }),
    },
    {
      name: 'dot',
      type: 'pictorialBar',
      symbol: 'circle',
      symbolSize: 16,
      z: 12,
      itemStyle: {
        color: colors[0],
        shadowColor: colors[0],
        shadowBlur: 10,
      },
      data: data.map((item) => ({
        value: item.value,
        symbolPosition: 'end',
      })),
    },
  ],
  animationDuration: 0,
  animationDurationUpdate: 1000,
  animationEasing: 'linear',
  animationEasingUpdate: 'linear',
}
</script>

<template>
  <VChart class="sc-chart" :option="option" autoresize />
</template>

<style scoped>
.sc-chart {
  width: 100%;
  height: 100%;
}
</style>
