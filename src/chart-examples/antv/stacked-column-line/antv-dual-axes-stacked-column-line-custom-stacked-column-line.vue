<template>
  <div class="demo-container">
    <div v-show="loading" class="chart-state">正在加载图表数据...</div>
    <div v-show="error" class="chart-state chart-state--error">{{ error }}</div>
    <div ref="chartRef" class="chart" />
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import * as G2Plot from '@antv/g2plot'

const chartRef = ref(null)
const loading = ref(true)
const error = ref('')
let chart = null

const uvBillData = [
  { time: '2024-01', value: 35, type: 'uv' },
  { time: '2024-02', value: 52, type: 'uv' },
  { time: '2024-03', value: 61, type: 'uv' },
  { time: '2024-04', value: 45, type: 'uv' },
  { time: '2024-05', value: 48, type: 'uv' },
  { time: '2024-06', value: 38, type: 'uv' },
]
const transformData = [
  { time: '2024-01', count: 20, type: 'pv' },
  { time: '2024-02', count: 32, type: 'pv' },
  { time: '2024-03', count: 41, type: 'pv' },
  { time: '2024-04', count: 25, type: 'pv' },
  { time: '2024-05', count: 28, type: 'pv' },
  { time: '2024-06', count: 18, type: 'pv' },
]
const data = [
  { year: '1991', value: 3, count: 10 },
  { year: '1992', value: 4, count: 8 },
  { year: '1993', value: 3.5, count: 12 },
  { year: '1994', value: 5, count: 9 },
  { year: '1995', value: 4.9, count: 13 },
  { year: '1996', value: 6, count: 11 },
  { year: '1997', value: 7, count: 14 },
  { year: '1998', value: 9, count: 12 },
  { year: '1999', value: 13, count: 15 },
]
const payload = {
  plotClass: 'DualAxes',
  options: {
    data: [uvBillData, transformData],
    xField: 'year',
    yField: ['value', 'count'],
    geometryOptions: [
      {
        geometry: 'column',
        isStack: true,
        seriesField: 'type',
        columnWidthRatio: 0.4,
        label: {},
      },
      {
        geometry: 'line',
      },
    ],
    legend: {
      marker: {
        symbol: 'circle',
        style: {
          lineWidth: 2,
          r: 6,
          stroke: '#5AD8A6',
          fill: '#fff',
        },
      },
      layout: 'vertical',
      position: 'right',
      itemName: {
        formatter: (val) => `@${val}`,
        style: {
          fill: '#333',
        },
      },
    },
    interactions: [
      {
        type: 'element-highlight',
      },
      {
        type: 'active-region',
      },
    ],
    animation: false,
    theme: 'custom-theme',
  },
}

onMounted(() => {
  try {
    const PlotClass = G2Plot[payload.plotClass]
    if (!PlotClass) {
      throw new Error('未知的 G2Plot 图表类型: ' + payload.plotClass)
    }
    chart = new PlotClass(chartRef.value, payload.options)
    chart.render()
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    error.value = msg
    console.error('[AntV example error]', msg, e)
  } finally {
    loading.value = false
  }
})

onBeforeUnmount(() => {
  if (chart) chart.destroy()
})
</script>

<style scoped>
.demo-container {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 280px;
  border-radius: inherit;
  overflow: hidden;
}

.chart {
  width: 100%;
  height: 100%;
  min-height: 360px;
}

.chart-state {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  z-index: 2;
}

.chart-state--error {
  color: #ff6b6b;
}
</style>
