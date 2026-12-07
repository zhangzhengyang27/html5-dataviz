<template>
  <v-chart class="demo0-chart" :option="option" autoresize />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRafInterval } from '../composables/useRafInterval'

const colors = ['#ACA891', '#6E918C']
const dataType = { inCount: '进口', outCount: '出口' }

const xData: string[] = []
const inData: number[] = []
const outData: number[] = []

for (let i = 0; i < 30; i++) {
  xData.push(`${i + 1}`.padStart(2, '0'))
  inData.push(Math.round(i * Math.random() * 1000))
  outData.push(Math.round(i * Math.random() * 1020))
}

const xLength = ref(0)
const zoomStart = ref(0)
const zoomEnd = ref(8)

useRafInterval(() => {
  zoomStart.value = xLength.value
  zoomEnd.value = xLength.value + 8
  xLength.value = (xLength.value + 1) % (xData.length - 8)
}, 2000)

const option = computed(() => ({
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    textStyle: { color: '#fff', fontSize: 14 },
    backgroundColor: 'rgba(110,145,140,0.3)',
    borderColor: colors[1],
    borderWidth: 1,
    borderRadius: 8,
  },
  grid: {
    outerBoundsMode: 'same',
    top: 10,
    bottom: 10,
    left: 12,
    right: 12,
  },
  legend: {
    right: 8,
    top: 0,
    itemGap: 16,
    data: Object.values(dataType).map((item, index) => ({
      name: item,
      icon: 'none',
      textStyle: { color: colors[index], fontSize: 14 },
    })),
  },
  xAxis: {
    type: 'category',
    axisLine: { lineStyle: { color: 'rgba(255, 255, 255, 0.1)' } },
    axisLabel: { interval: 0, color: 'rgba(255, 255, 255, 0.6)', fontSize: 13 },
    splitLine: { show: false },
    axisTick: { show: false },
    data: xData,
  },
  yAxis: {
    type: 'value',
    axisLabel: { interval: 0, color: 'rgba(255, 255, 255, 0.6)', fontSize: 13 },
    splitLine: { show: false },
    axisLine: {
      show: true,
      lineStyle: { color: 'rgba(255, 255, 255, 0.1)' },
    },
  },
  dataZoom: {
    type: 'slider',
    show: false,
    realtime: true,
    startValue: zoomStart.value,
    endValue: zoomEnd.value,
  },
  series: [
    {
      name: dataType.inCount,
      type: 'line',
      symbol: 'none',
      smooth: true,
      itemStyle: { color: colors[0] },
      markPoint: {
        symbol: 'rect',
        symbolSize: [56, 22],
        symbolOffset: [0, -10],
        label: { fontSize: 12 },
        data: [{ type: 'max', name: '最大值' }],
      },
      data: inData,
    },
    {
      name: dataType.outCount,
      type: 'line',
      symbol: 'none',
      smooth: true,
      itemStyle: { color: colors[1] },
      markPoint: {
        symbol: 'rect',
        symbolSize: [56, 22],
        symbolOffset: [0, -10],
        label: { fontSize: 12 },
        data: [{ type: 'max', name: '最大值' }],
      },
      data: outData,
    },
  ],
}))
</script>

<style scoped>
.demo0-chart {
  width: 100%;
  height: 100%;
  min-height: 0;
}
</style>
