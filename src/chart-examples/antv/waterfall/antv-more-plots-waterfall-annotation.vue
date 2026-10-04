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

const annotations = [
  { type: 'text', position: ['min', 'max'], content: '总数', style: { textAlign: 'left' } },
]
const data = [
  { quarter: '一季度', value: 38 },
  { quarter: '二季度', value: 52 },
  { quarter: '三季度', value: 61 },
  { quarter: '四季度', value: 45 },
]
// 数值格式化（下方 meta.value.formatter 引用；导出时此定义曾丢失）
const formatter = (v) => `${v}`.replace(/\d{1,3}(?=(\d{3})+$)/g, (s) => `${s},`)
const payload = {
  plotClass: 'Waterfall',
  options: {
    data,
    padding: 'auto',
    appendPadding: [20, 0, 0, 0],
    xField: 'quarter',
    yField: 'value',
    meta: {
      quarter: {
        alias: '月份',
      },
      value: {
        alias: '销售量',
        min: 0,
        formatter,
      },
    },
    /** 展示总计 */
    total: {
      label: '总计',
      style: {
        fill: '#96a6a6',
      },
    },
    /** 数据标签展示模式：绝对值 */
    labelMode: 'absolute',
    label: {
      style: {
        fontSize: 12,
      },
    },

    annotations,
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
