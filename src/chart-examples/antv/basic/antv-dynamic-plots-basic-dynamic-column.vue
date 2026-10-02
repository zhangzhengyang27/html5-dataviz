<script setup>
const width = 600
const height = 400
const size = 36
import { ref, onMounted } from 'vue'
import { Column } from '@antv/g2plot'

const chartRef = ref(null)

onMounted(() => {
  const data = [
    { type: '1-3秒', value: 0.16 },
    { type: '4-10秒', value: 0.125 },
    { type: '11-30秒', value: 0.24 },
    { type: '31-60秒', value: 0.19 },
    { type: '1-3分', value: 0.22 },
    { type: '3-10分', value: 0.05 },
    { type: '10-30分', value: 0.01 },
    { type: '30+分', value: 0.015 },
  ]

  const paletteSemanticRed = '#F4664A'
  const brandColor = '#5B8FF9'
  const chart = new Column(chartRef.value, {
    data,
    xField: 'type',
    yField: 'value',
    seriesField: 'value',
    color: ({ value }) => {
      if (value < 0.05) {
        return paletteSemanticRed
      }
      return brandColor
    },
    legend: false,
  })

  chart.render()
  setInterval(() => {
    chart.changeData(data.map((d) => ({ ...d, value: d.value * Math.random() })))
  }, 1200)
})
</script>

<template>
  <div class="chart-wrap">
    <div ref="chartRef" class="chart-container"></div>
  </div>
</template>

<style scoped>
.chart-wrap {
  width: 100%;
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
}
.chart-container {
  width: 100%;
  height: 100%;
}
</style>
