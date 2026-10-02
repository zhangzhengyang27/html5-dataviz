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

const X_FIELD = 'x'
const Y_FIELD = 'y'
const TOOLTIP_TITLE = 'title'
const CONVERSTION_RATE = 'conversionRate'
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
const newData = data
const payload = {
  plotClass: 'Column',
  options: {
    data: newData,
    xField: X_FIELD,
    yField: Y_FIELD,
    seriesField: X_FIELD,
    columnBackground: {},
    xAxis: false,
    yAxis: false,
    label: false,
    legend: false,
    shape: 'link-funnel',
    appendPadding: [60, 0, 20, 0],
    tooltip: {
      showTitle: false,
      shared: false,
      customItems: (item) => {
        const { data } = item[0]
        return [
          {
            ...item[0],
            name: data[TOOLTIP_TITLE],
            value: data[CONVERSTION_RATE],
          },
        ]
      },
    },
    interactions: [
      {
        type: 'tooltip',
        cfg: {
          // 重新定义 tooltip 的触发时机，只有hover到 name='column'(实际柱子)的时候，才展示 tooltip
          start: [
            {
              trigger: 'conversion:mousemove',
              action: 'tooltip:show',
              throttle: { wait: 50, leading: true, trailing: false },
            },
            {
              trigger: 'conversion:touchmove',
              action: 'tooltip:show',
              throttle: { wait: 50, leading: true, trailing: false },
            },
            {
              trigger: 'rate-text:mousemove',
              action: 'tooltip:show',
              throttle: { wait: 50, leading: true, trailing: false },
            },
            {
              trigger: 'rate-text:touchmove',
              action: 'tooltip:show',
              throttle: { wait: 50, leading: true, trailing: false },
            },
          ],
          end: [
            { trigger: 'conversion:mouseleave', action: 'tooltip:hide' },
            { trigger: 'conversion:touchend', action: 'tooltip:hide' },
            { trigger: 'rate-text:mouseleave', action: 'tooltip:hide' },
            { trigger: 'rate-text:touchend', action: 'tooltip:hide' },
            { trigger: 'plot:leave', action: 'tooltip:hide' },
          ],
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
