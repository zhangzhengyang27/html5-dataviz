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

import { last } from '@antv/util'
import { Sunburst } from '@antv/g2plot'
function lightenColor(hex, ratio) {
  const num = parseInt(hex.replace('#', ''), 16)
  const r = (num >> 16) + Math.round((255 - (num >> 16)) * ratio)
  const g = ((num >> 8) & 0xff) + Math.round((255 - ((num >> 8) & 0xff)) * ratio)
  const b = (num & 0xff) + Math.round((255 - (num & 0xff)) * ratio)
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)
}
function getPaletteByColor(color, count) {
  const n = Math.max(count, 1)
  const colors = []
  for (let i = 0; i < n; i++) {
    colors.push(lightenColor(color, i / Math.max(n - 1, 1)))
  }
  return colors
}
const colors = [
  '#5470c6',
  '#91cc75',
  '#fac858',
  '#ee6666',
  '#73c0de',
  '#3ba272',
  '#fc8452',
  '#9a60b4',
  '#ea7ccc',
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
  plotClass: 'Sunburst',
  options: {
    data,
    innerRadius: 0.3,
    interactions: [{ type: 'element-active' }],
    hierarchyConfig: {
      field: 'sum',
    },
    sunburstStyle: (datum) => {
      const depth = datum.depth
      const nodeIndex = datum.nodeIndex

      const ancestorIndex = last(datum[Sunburst.NODE_ANCESTORS_FIELD])?.nodeIndex || 0

      const colorIndex = depth === 1 ? nodeIndex : ancestorIndex
      let color = colors[colorIndex % colors.length]

      if (depth > 1) {
        const newColors = getPaletteByColor(
          color,
          last(datum[Sunburst.NODE_ANCESTORS_FIELD])?.childNodeCount
        )
        color = newColors[nodeIndex % colors.length]
      }

      return {
        fill: color,
        stroke: '#fff',
        lineWidth: 0.5,
      }
    },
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
