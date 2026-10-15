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
    const data = {
      name: 'root',
      children: [
        { name: '前端', children: [{ name: 'Vue', r: 30 }, { name: 'React', r: 26 }, { name: 'Angular', r: 18 }] },
        { name: '后端', children: [{ name: 'Node', r: 24 }, { name: 'Go', r: 20 }, { name: 'Java', r: 28 }] },
        { name: '算法', children: [{ name: 'CV', r: 16 }, { name: 'NLP', r: 14 }] },
      ],
    };
    return { plotClass: 'CirclePacking', options: {
      autoFit: true,
      padding: 0,
      data,
      sizeField: 'r',
      color: 'rgb(252, 253, 191)-rgb(231, 82, 99)-rgb(183, 55, 121)',
      label: { formatter: ({ name }) => (name === 'root' ? '' : name) },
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
