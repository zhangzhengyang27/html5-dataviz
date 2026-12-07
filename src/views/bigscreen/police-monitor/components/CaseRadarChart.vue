<script setup lang="ts">
const option = {
  tooltip: { trigger: 'axis' },
  legend: {
    x: 'left',
    orient: 'vertical',
    data: ['主观动机', '附着动机', '潜藏危机'],
    textStyle: { color: '#0089f3' },
  },
  polar: [
    {
      indicator: [
        { text: 'CASENO01', max: 100 },
        { text: 'CASENO02', max: 100 },
        { text: 'CASENO03', max: 100 },
        { text: 'CASENO04', max: 100 },
        { text: 'CASENO05', max: 100 },
        { text: 'CASENO06', max: 100 },
      ],
      splitArea: {
        show: true,
        areaStyle: { color: ['rgba(250,0,250,0)', 'rgba(250,0,250,0)', 'rgba(250,0,250,0)'] },
      },
      axisLine: {
        show: true,
        lineStyle: { color: '#08ffff', width: 2, type: 'solid' },
      },
      splitLine: {
        show: true,
        lineStyle: { width: 2, color: '#165ec5' },
      },
      name: { textStyle: { color: '#0193f6' } },
      radius: 100,
    },
  ],
  series: [
    {
      name: '',
      type: 'radar',
      itemStyle: {
        normal: { areaStyle: { type: 'default' } },
      },
      data: [
        {
          value: [97, 42, 88, 94, 90, 86],
          name: '主观动机',
          itemStyle: { normal: { color: '#08fdfe' } },
        },
        {
          value: [97, 32, 74, 95, 88, 92],
          name: '附着动机',
          itemStyle: { normal: { color: '#ffdd32' } },
        },
        {
          value: [77, 32, 75, 95, 88, 88],
          name: '潜藏危机',
          itemStyle: { normal: { color: '#ff5722' } },
        },
      ],
    },
  ],
}
</script>

<template>
  <v-chart class="w-full h-full" :option="option" autoresize />
</template>
