<template>
  <div class="demo-container">
    <div ref="chartRef" class="chart" />
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import * as G2Plot from '@antv/g2plot'

const chartRef = ref(null)
let chart = null

const payload = (() => {
    const data = [];
    ['中国', '美国', '德国'].forEach((country, ci) => {
      for (let y = 2018; y <= 2024; y++) {
        data.push({ year: String(y), value: Math.round(80 + ci * 40 + (y - 2018) * 25 + (y % 3) * 10), country });
      }
    });
    return { plotClass: 'Line', options: {
      padding: 'auto',
      appendPadding: [8, 10, 0, 10],
      data,
      xField: 'year',
      yField: 'value',
      seriesField: 'country',
      smooth: true,
      lineStyle: ({ country }) => ({ stroke: country === '中国' ? '#f4664a' : '#5b8ff9', lineWidth: 2 }),
      tooltip: { showMarkers: false },
    } };
})()

onMounted(() => {
  try {
    const PlotClass = G2Plot[payload.plotClass]
    if (!PlotClass) {
      throw new Error('未知的 G2Plot 图表类型: ' + payload.plotClass)
    }
    chart = new PlotClass(chartRef.value, payload.options)
    chart.render()
  } catch (err) {
    console.error('[AntV example error]', err)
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
</style>
