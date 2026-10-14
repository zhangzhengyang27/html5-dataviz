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
        type: 'bar',
        region: { start: { x: 0, y: 0 }, end: { x: 0.45, y: 0.45 } },
        options: {
          data: data.bar,
          xField: 'count',
          yField: 'area',
          seriesField: 'type',
          isStack: true,
          tooltip: {
            shared: true,
            showCrosshairs: false,
            showMarkers: false,
          },
          label: {},
          interactions: [{ type: 'active-region' }],
        },
      },
      {
        type: 'pie',
        region: { start: { x: 0.5, y: 0 }, end: { x: 1, y: 0.45 } },
        options: {
          data: data.pie,
          angleField: 'bill',
          colorField: 'area',
          tooltip: {
            showMarkers: false,
          },
          radius: 0.85,
          label: { type: 'inner', formatter: '{name}', offset: '-15%' },
          interactions: [
            { type: 'element-active' },
            {
              type: 'association-tooltip',
              cfg: {
                start: [
                  {
                    trigger: 'element:mousemove',
                    action: 'association:showTooltip',
                    arg: { dim: 'x', linkField: 'area' },
                  },
                ],
              },
            },
            {
              type: 'association-highlight',
              cfg: {
                start: [
                  {
                    trigger: 'element:mousemove',
                    action: 'association:highlight',
                    arg: { linkField: 'area' },
                  },
                ],
              },
            },
          ],
        },
      },
      {
        type: 'area',
        region: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.95 } },
        options: {
          data: data.line,
          xField: 'time',
          yField: 'value',
          seriesField: 'type',
          line: {},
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
