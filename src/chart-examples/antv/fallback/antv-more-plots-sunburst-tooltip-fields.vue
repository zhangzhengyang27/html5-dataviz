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
        { name: '亚洲', children: [{ name: '中国', sum: 300, symbol: 'CN' }, { name: '日本', sum: 150, symbol: 'JP' }] },
        { name: '欧洲', children: [{ name: '德国', sum: 180, symbol: 'DE' }, { name: '法国', sum: 120, symbol: 'FR' }] },
        { name: '美洲', children: [{ name: '美国', sum: 260, symbol: 'US' }] },
      ],
    };
    return { plotClass: 'Sunburst', options: {
      data,
      innerRadius: 0.3,
      interactions: [{ type: 'element-active' }],
      rawFields: ['symbol'],
      meta: { symbol: { alias: '国家' } },
      hierarchyConfig: { field: 'sum', ignoreParentValue: false },
      tooltip: {
        fields: ['path', 'symbol', 'value'],
        formatter: (datum) => ({
          name: datum.symbol ? `${datum.symbol} ${datum.path}` : datum.path,
          value: datum.value,
        }),
      },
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
