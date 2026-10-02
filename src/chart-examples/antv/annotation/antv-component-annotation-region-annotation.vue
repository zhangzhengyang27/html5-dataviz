<script setup lang="ts">
// @ts-nocheck
const width = 600
const height = 400
const size = 36
const annotations = [
  { type: 'text', position: ['min', 'max'], content: '总数', style: { textAlign: 'left' } },
]
import { ref, onMounted } from 'vue'
import { Column } from '@antv/g2plot'

const chartRef = ref(null)

onMounted(() => {
  const data = [
    { month: '1', value: 1078 },
    { month: '2', value: 1216 },
    { month: '3', value: 758 },
    { month: '4', value: 623 },
    { month: '5', value: 319 },
    { month: '6', value: 422 },
    { month: '7', value: -4 },
    { month: '8', value: -217 },
    { month: '9', value: -358 },
    { month: '10', value: 1513 },
    { month: '11', value: 1388 },
    { month: '12', value: 597 },
  ]

  const chart = new Column(chartRef.value, {
    data,
    padding: 'auto',
    xField: 'month',
    yField: 'value',
    meta: {
      value: {
        max: 2000,
        min: -1000,
      },
      month: {
        formatter: (val) => `${val} 月`,
      },
    },
    annotations: [
      {
        type: 'region',
        // @ts-ignore todo 修复 G2 类型定义
        start: (xScale: any) => {
          const ratio = xScale.ticks ? 1 / xScale.ticks.length : 1
          const x = xScale.scale('7') - ratio / 2
          return [`${x * 100}%`, '0%']
        },
        // @ts-ignore todo 修复 G2 类型定义
        end: (xScale: any) => {
          const ratio = xScale.ticks ? 1 / xScale.ticks.length : 1
          const x = xScale.scale('9') + ratio / 2
          return [`${x * 100}%`, '100%']
        },
      },
    ],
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
