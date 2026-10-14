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
  { x: '可视化', value: 128 },
  { x: '数据', value: 106 },
  { x: '图表', value: 95 },
  { x: '分析', value: 82 },
  { x: '大屏', value: 74 },
  { x: '前端', value: 66 },
  { x: '交互', value: 61 },
  { x: '设计', value: 55 },
  { x: '动效', value: 48 },
  { x: '渲染', value: 43 },
  { x: '引擎', value: 39 },
  { x: '地图', value: 35 },
  { x: '三维', value: 31 },
  { x: '算法', value: 27 },
  { x: '开源', value: 24 },
  { x: '社区', value: 21 },
  { x: '文档', value: 18 },
  { x: '性能', value: 16 },
]
const payload = {
  plotClass: 'WordCloud',
  options: {
    data,
    wordField: 'name',
    weightField: 'value',
    colorField: 'type',
    wordStyle: {
      fontFamily: 'Verdana',
      fontSize: 16,
      rotation: 0,
    },
    placementStrategy(word, index, words) {
      const width = this.ele.clientWidth
      const height = this.ele.clientHeight
      const length = words.length

      return {
        x: (width / (length + 1)) * (index + 1),
        y: (height / (length + 1)) * (index + 1),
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
