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

const width = 600
const height = 400
const size = 36
const data = [
  { cut: 'Ideal', clarity: 'IF', carat: 0.3, price: 950 },
  { cut: 'Ideal', clarity: 'VVS1', carat: 0.4, price: 1150 },
  { cut: 'Ideal', clarity: 'VS1', carat: 0.5, price: 1400 },
  { cut: 'Premium', clarity: 'IF', carat: 0.35, price: 1050 },
  { cut: 'Premium', clarity: 'VVS1', carat: 0.45, price: 1250 },
  { cut: 'Premium', clarity: 'VS1', carat: 0.55, price: 1500 },
  { cut: 'Very Good', clarity: 'IF', carat: 0.32, price: 900 },
  { cut: 'Very Good', clarity: 'VVS1', carat: 0.42, price: 1100 },
  { cut: 'Very Good', clarity: 'VS1', carat: 0.52, price: 1350 },
  { cut: 'Good', clarity: 'IF', carat: 0.38, price: 850 },
  { cut: 'Good', clarity: 'VVS1', carat: 0.48, price: 1000 },
  { cut: 'Good', clarity: 'VS1', carat: 0.58, price: 1300 },
]
const payload = {
  plotClass: 'Facet',
  options: {
    appendPadding: [0, 0, 16, 0],
    padding: 16,
    type: 'matrix',
    fields: ['SepalLength', 'SepalWidth', 'PetalLength', 'PetalWidth'],
    data,
    meta: {
      Species: { sync: true },
      SepalLength: { sync: true, nice: true },
      SepalWidth: { nice: true },
      PetalLength: { nice: true },
      PetalWidth: { nice: true },
    },
    axes: {},
    eachView: (view, facet) => {
      if (facet.rowIndex === facet.columnIndex) {
        return {
          type: 'histogram',
          options: {
            data: facet.data,
            binField: facet.columnField,
            binNumber: 30,
            stackField: 'Species',
            isStack: true,
            columnStyle: { stroke: null },
          },
        }
      }
      return {
        type: 'scatter',
        options: {
          data: facet.data,
          xField: facet.columnField,
          yField: facet.rowField,
          colorField: 'type',
          shape: 'circle',
          pointStyle: { fillOpacity: 0.3, stroke: null },
          size: 3,
        },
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
