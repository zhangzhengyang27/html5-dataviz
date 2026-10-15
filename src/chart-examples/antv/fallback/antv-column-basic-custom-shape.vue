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
    const data = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'].map((type, idx) => ({ type, value: Math.round(40 + Math.sin(idx / 2) * 25 + idx * 2) }));
    return { plotClass: 'Column', options: {
      data,
      xField: 'type',
      yField: 'value',
      // 自定义样式：年末月份高亮（原 demo 为 G2 底层自定义 shape，此处以颜色回调近似）
      color: ({ type }) => (type === '12月' ? '#f4664a' : '#5b8ff9'),
      label: { position: 'middle' },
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
