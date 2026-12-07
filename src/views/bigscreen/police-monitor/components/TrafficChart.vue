<script setup lang="ts">
const option = {
  tooltip: { trigger: 'axis' },
  grid: { x: 3, y: 3, x2: 3, y2: 3 },
  color: ['#f40e0e', '#1586ee'],
  xAxis: [
    {
      type: 'category',
      boundaryGap: false,
      data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { show: false },
      splitLine: { show: false },
    },
  ],
  yAxis: [
    {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { show: false },
      splitLine: { show: false },
      splitArea: { show: true, areaStyle: { color: ['rgba(0,0,0,0)', 'rgba(0,0,0,0)'] } },
    },
  ],
  series: [
    {
      name: '拥堵',
      type: 'line',
      smooth: true,
      itemStyle: { normal: { areaStyle: { type: 'default', color: 'rgba(244,14,14,0.3)' } } },
      lineStyle: { color: '#f40e0e' },
      data: [10, 12, 21, 54, 260, 830, 710],
    },
    {
      name: '畅通',
      type: 'line',
      smooth: true,
      itemStyle: { normal: { areaStyle: { type: 'default', color: 'rgba(21,134,238,0.3)' } } },
      lineStyle: { color: '#1586ee' },
      data: [1320, 1132, 601, 234, 120, 90, 20],
    },
  ],
}
</script>

<template>
  <v-chart class="w-full h-full" :option="option" autoresize />
</template>
