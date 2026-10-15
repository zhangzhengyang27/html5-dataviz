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
    const lineData = [];
    for (let i = 0; i < 60; i++) {
      const anomaly = i === 28 || i === 45;
      lineData.push({
        time: `10:${String(i).padStart(2, '0')}`,
        value: Math.round(anomaly ? 260 + (i % 5) * 10 : 100 + Math.sin(i / 5) * 30 + (i % 7) * 3),
        type: anomaly ? 'anomaly' : 'actual',
      });
    }
    return { plotClass: 'Mix', options: {
      appendPadding: 8,
      syncViewPadding: true,
      tooltip: { shared: true, showMarkers: false, showCrosshairs: true, offsetY: -50 },
      legend: { position: 'top-left' },
      plots: [
        { type: 'line', options: {
          data: lineData,
          xField: 'time',
          yField: 'value',
          seriesField: 'type',
          color: ['#588af1', '#ffa45c', '#f4664a'],
          point: { size: ({ type }) => (type === 'anomaly' ? 6 : 0) },
          yAxis: { label: { formatter: (v) => `${v}`.replace(/\d{1,3}(?=(\d{3})+$)/g, (s) => `${s},`) } },
        } },
      ],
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
