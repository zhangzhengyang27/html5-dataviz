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
const payload = {
  plotClass: 'Mix',
  options: {
    appendPadding: 8,
    syncViewPadding: true,
    tooltip: { shared: true, showMarkers: false, showCrosshairs: true, offsetY: -50 },
    views: [
      {
        data: data1,
        axes: {},
        meta: {
          time: {
            type: 'time',
            mask: 'MM-DD',
            nice: true,
            tickInterval: 24 * 3600 * 1000 * 2,
            range: [0, 1],
          },
          temperature: {
            nice: true,
            sync: true,
            alias: '温度范围',
          },
        },
        // view1: prepare a area plot, mapping position to `time*temperature`
        geometries: [
          {
            type: 'area',
            xField: 'time',
            seriesField: 'type',
            yField: 'temperature',
            mapping: {},
          },
        ],
      },
      {
        data: data2,
        axes: false,
        meta: {
          time: {
            type: 'time',
            mask: 'MM-DD',
            nice: true,
            tickInterval: 24 * 3600 * 1000 * 2,
            range: [0, 1],
          },
          temperature: {
            sync: 'temperature',
            alias: '温度',
          },
        },
        // view2: prepare a line plot and point plot, mapping position to `time*temperature` (share data)
        geometries: [
          {
            type: 'line',
            xField: 'time',
            yField: 'temperature',
            mapping: {},
          },
          {
            type: 'point',
            xField: 'time',
            yField: 'temperature',
            mapping: {
              shape: 'circle',
              style: {
                fillOpacity: 1,
              },
            },
          },
        ],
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
