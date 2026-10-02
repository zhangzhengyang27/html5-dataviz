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

function getDataByArea(area) {
  const times = ['2024-01', '2024-02', '2024-03', '2024-04', '2024-05', '2024-06']
  return times.map((time, i) => ({
    time,
    value: 18 + ((i * 7 + area.length * 3) % 30),
    area,
  }))
}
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
    // 关闭 chart 上的 tooltip，子 view 开启 tooltip
    tooltip: false,
    plots: [
      {
        type: 'line',
        region: { start: { x: 0, y: 0 }, end: { x: 1, y: 0.3 } },
        options: {
          data: data.line,
          xField: 'time',
          yField: 'value',
          seriesField: 'area',
          point: { style: { r: 2.5 } },
          meta: {
            time: { range: [0, 1] },
          },
          interactions: [{ type: 'association-active' }, { type: 'association-highlight' }],
        },
      },
      {
        type: 'line',
        region: { start: { x: 0, y: 0.32 }, end: { x: 0.5, y: 0.65 } },
        options: {
          data: getDataByArea('华东'),
          xField: 'time',
          yField: 'value',
          seriesField: 'area',
          interactions: [{ type: 'association-highlight' }],
          point: {
            style: { r: 2.5 },
            state: {
              active: {
                style: {
                  lineWidth: 1,
                  r: 3,
                },
              },
            },
          },
          meta: {
            time: { range: [0, 1] },
          },
          smooth: true,
          tooltip: {
            showCrosshairs: true,
            shared: true,
          },
          state: {
            active: {
              style: {
                lineWidth: 3,
              },
            },
          },
        },
      },
      {
        type: 'line',
        region: { start: { x: 0.5, y: 0.32 }, end: { x: 1, y: 0.65 } },
        options: {
          data: getDataByArea('华北'),
          xField: 'time',
          yField: 'value',
          seriesField: 'area',
          interactions: [{ type: 'association-highlight' }],
          point: { style: { r: 2.5 } },
          meta: {
            time: { range: [0, 1] },
          },
          smooth: true,
          tooltip: {
            showCrosshairs: true,
            shared: true,
          },
        },
      },
      {
        type: 'line',
        region: { start: { x: 0, y: 0.67 }, end: { x: 0.5, y: 1 } },
        options: {
          data: getDataByArea('中南'),
          xField: 'time',
          yField: 'value',
          seriesField: 'area',
          interactions: [{ type: 'association-highlight' }],
          point: { style: { r: 2.5 } },
          meta: {
            time: { range: [0, 1] },
          },
          smooth: true,
          tooltip: {
            showCrosshairs: true,
            shared: true,
          },
        },
      },
      {
        type: 'line',
        region: { start: { x: 0.5, y: 0.67 }, end: { x: 1, y: 1 } },
        options: {
          data: getDataByArea('西南'),
          xField: 'time',
          yField: 'value',
          seriesField: 'area',
          interactions: [{ type: 'association-highlight' }],
          point: { style: { r: 2.5 } },
          meta: {
            time: { range: [0, 1] },
          },
          smooth: true,
          tooltip: {
            showCrosshairs: true,
            shared: true,
          },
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
