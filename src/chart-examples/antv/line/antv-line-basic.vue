<script setup>
const width = 600
const height = 400
const size = 36
import { ref, onMounted } from 'vue'
import { Line } from '@antv/g2plot'

const containerRef = ref(null)

onMounted(() => {
  const data = [
    { month: '一月', value: 120 },
    { month: '二月', value: 200 },
    { month: '三月', value: 150 },
    { month: '四月', value: 80 },
    { month: '五月', value: 70 },
    { month: '六月', value: 110 },
    { month: '七月', value: 130 },
  ]

  const line = new Line(containerRef.value, {
    data,
    xField: 'month',
    yField: 'value',
    smooth: true,
    color: '#6366f1',
    point: {
      size: 4,
      shape: 'circle',
    },
    label: {},
  })

  line.render()
})
</script>

<template>
  <div ref="containerRef" class="chart-wrap"></div>
</template>

<style scoped>
.chart-wrap {
  width: 100%;
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
}
</style>
