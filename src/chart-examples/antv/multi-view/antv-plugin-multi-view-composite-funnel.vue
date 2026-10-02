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

const expectData = [
  { name: '预期', value: 100 },
  { name: '目标', value: 80 },
  { name: '实际', value: 60 },
]
const actualData = [
  { name: '预期', value: 90 },
  { name: '目标', value: 70 },
  { name: '实际', value: 50 },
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
    options: { data, xField: 'x', yField: 'y' },
  },
  {
    type: 'column',
    region: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 1 } },
    options: { data, xField: 'x', yField: 'y' },
  },
]
const payload = {
  plotClass: 'Mix',
  options: {
    appendPadding: [8, 40, 8, 18],
    syncViewPadding: true,
    meta: {
      value: { sync: true },
    },
    tooltip: { shared: true, showMarkers: false, showTitle: false },
    plots: [
      {
        type: 'funnel',
        options: {
          data: expectData,
          yField: 'value',
          xField: 'name',
          shape: 'pyramid',
          conversionTag: false,
          label: { position: 'right', style: { fill: 'rgba(0,0,0,0.65)' }, offsetX: 10 },
          funnelStyle: { fillOpacity: 0.85 },
        },
      },
      {
        type: 'funnel',
        options: {
          data: actualData,
          yField: 'value',
          xField: 'name',
          shape: 'pyramid',
          conversionTag: false,
          label: false,
          funnelStyle: { lineWidth: 1, stroke: '#fff' },
        },
      },
    ],
    interactions: [{ type: 'element-active' }],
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
