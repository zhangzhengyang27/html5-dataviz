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

const data1 = [
  { time: '一月', type: 'A', value: 10 },
  { time: '二月', type: 'A', value: 20 },
  { time: '三月', type: 'A', value: 15 },
]
const data2 = [
  { time: '一月', type: 'B', value: 8 },
  { time: '二月', type: 'B', value: 12 },
  { time: '三月', type: 'B', value: 18 },
]
const data = [
  { x: '一月', y: 38, type: '一类' },
  { x: '二月', y: 52, type: '一类' },
  { x: '三月', y: 61, type: '一类' },
  { x: '四月', y: 45, type: '一类' },
  { x: '五月', y: 48, type: '一类' },
  { x: '六月', y: 38, type: '一类' },
  { x: '一月', y: 20, type: '二类' },
  { x: '二月', y: 32, type: '二类' },
  { x: '三月', y: 41, type: '二类' },
  { x: '四月', y: 25, type: '二类' },
  { x: '五月', y: 28, type: '二类' },
  { x: '六月', y: 18, type: '二类' },
]
const plots = [
  {
    type: 'line',
    region: { start: { x: 0, y: 0 }, end: { x: 1, y: 0.5 } },
    options: { data, xField: 'time', yField: 'type' },
  },
  {
    type: 'column',
    region: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 1 } },
    options: { data, xField: 'time', yField: 'type' },
  },
]
const payload = {
  plotClass: 'Mix',
  options: {
    tooltip: {
      showMarkers: false,
    },
    plots: [
      {
        type: 'pie',
        region: {
          start: { x: 0.2, y: 0.2 },
          end: { x: 0.8, y: 0.8 },
        },
        options: {
          data: data1,
          angleField: 'type',
          colorField: 'type',
          radius: 0.6,
          label: {
            type: 'inner',
            autoRotate: false,
            formatter: (d) => d.type,
            offset: '-40%',
            style: { textAlign: 'center' },
          },
        },
      },
      {
        type: 'pie',
        options: {
          data: data2,
          angleField: 'type',
          colorField: 'type',
          radius: 0.88,
          innerRadius: 0.68,
          statistic: null,
        },
      },
    ],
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
