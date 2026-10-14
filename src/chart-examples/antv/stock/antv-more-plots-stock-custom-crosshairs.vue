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
  { x: '2018-01', open: 20, close: 24, high: 26, low: 19 },
  { x: '2018-02', open: 24, close: 22, high: 25, low: 21 },
  { x: '2018-03', open: 22, close: 27, high: 28, low: 21.5 },
  { x: '2018-04', open: 27, close: 25, high: 27.5, low: 24 },
  { x: '2018-05', open: 25, close: 29, high: 30, low: 24.5 },
  { x: '2018-06', open: 29, close: 31, high: 32, low: 28 },
  { x: '2018-07', open: 31, close: 28, high: 31.5, low: 27 },
  { x: '2018-08', open: 28, close: 26, high: 29, low: 25 },
  { x: '2018-09', open: 26, close: 30, high: 31, low: 25.5 },
  { x: '2018-10', open: 30, close: 33, high: 34, low: 29 },
]
const payload = {
  plotClass: 'Stock',
  options: {
    data,
    xField: 'x',
    yField: ['open', 'close', 'high', 'low'],
    meta: {
      vol: { alias: '成交量' },
      open: { alias: '开盘价' },
      close: { alias: '收盘价' },
      high: { alias: '最高价' },
      low: { alias: '最低价' },
    },
    tooltip: {
      crosshairs: {
        // 自定义 crosshairs line 样式
        line: {
          style: {
            lineWidth: 0.5,
            stroke: 'rgba(0,0,0,0.25)',
          },
        },
        text: (type, defaultContent, items) => {
          let textContent
          if (type === 'x') {
            const item = items[0]
            textContent = item ? item.title : defaultContent
          } else {
            textContent = `${defaultContent.toFixed(2)}`
          }
          return {
            position: type === 'y' ? 'start' : 'end',
            content: textContent,
            // 自定义 crosshairs text 样式
            style: {
              fill: '#dfdfdf',
            },
          }
        },
        // 自定义 crosshairs textBackground 样式
        textBackground: {
          padding: [4, 8],
          style: {
            fill: '#363636',
          },
        },
      },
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
