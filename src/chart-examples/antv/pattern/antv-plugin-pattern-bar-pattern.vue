<script setup>
const width = 600
const height = 400
const size = 36
import { ref, onMounted } from 'vue'
import { Bar, getCanvasPattern } from '@antv/g2plot'

const chartRef = ref(null)

import { deepMix } from '@antv/util'
onMounted(() => {
  const data = [
    { type: '分类一', value: 27 },
    { type: '分类二', value: 25 },
    { type: '分类三', value: 18 },
    { type: '分类四', value: 15 },
    { type: '分类五', value: 10 },
  ]

  const PATTERN_MAP = {
    分类一: {
      type: 'dot',
    },
    分类二: {
      type: 'line',
    },
    分类三: {
      type: 'square',
    },
    分类四: {
      type: 'line',
      cfg: {
        spacing: 6,
        lineWidth: 2,
        rotation: 90,
      },
    },
    分类五: {
      type: 'square',
      cfg: {
        size: 5,
        padding: 2,
        rotation: 45,
        isStagger: false,
      },
    },
  }

  const pattern = ({ type }, color) =>
    getCanvasPattern(deepMix({}, PATTERN_MAP[type], { cfg: { backgroundColor: color } }))

  const chart = new Bar(chartRef.value, {
    data,
    xField: 'value',
    yField: 'type',
    // 可不设置
    seriesField: 'type',
    legend: {
      marker: (text, index, item) => {
        const color = item.style.fill
        return {
          style: {
            fill: pattern({ type: text }, color),
            r: 8,
          },
        }
      },
    },
    pattern: ({ type }) => {
      return PATTERN_MAP[type] || { type: 'dot' }
    },
  })

  chart.render()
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
