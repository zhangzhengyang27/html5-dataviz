<script setup lang="ts">


const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
    },
    legend: {
      data: ['字段1', '字段2', '字段3'],
      right: 'center',
      top: 0,
      textStyle: { color: '#fff' },
      itemWidth: 12,
      itemHeight: 10,
    },
    grid: {
      left: '0',
      right: '20',
      bottom: '0',
      top: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: [
        '字段1',
        '字段2',
        '字段3',
        '字段4',
        '字段5',
        '字段6',
        '字段7',
        '字段8',
        '字段9',
        '字段10',
      ],
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.3)' } },
      axisLabel: {
        textStyle: { color: 'rgba(255,255,255,.6)', fontSize: 14 },
      },
    },
    yAxis: {
      type: 'value',
      splitNumber: 4,
      axisTick: { show: false },
      splitLine: {
        show: true,
        lineStyle: { color: 'rgba(255,255,255,0.1)' },
      },
      axisLabel: {
        textStyle: { color: 'rgba(255,255,255,.6)', fontSize: 14 },
      },
      axisLine: { show: false },
    },
    series: [
      {
        name: '字段1',
        type: 'bar',
        stack: 'a',
        barWidth: '30',
        barGap: 0,
        itemStyle: { color: '#8bd46e' },
        data: [331, 497, 440, 81, 163, 366, 57, 188, 172, 2295],
      },
      {
        name: '字段2',
        type: 'bar',
        stack: 'a',
        barWidth: '30',
        barGap: 0,
        itemStyle: { color: '#f5804d', barBorderRadius: 0 },
        data: [48, -97, 56, -59, 90, 98, 64, 61, -8, 253],
      },
      {
        name: '字段3',
        type: 'bar',
        stack: 'a',
        barWidth: '30',
        barGap: 0,
        itemStyle: { color: '#248ff7', barBorderRadius: 0 },
        data: [-13, -21, -112, 5, 0, -5, 72, -3, 8, -69],
      },
    ],
  }
</script>

<template>
  <div class="h-full w-full">
    <v-chart class="h-full w-full" :option="option" autoresize />
  </div>
</template>
