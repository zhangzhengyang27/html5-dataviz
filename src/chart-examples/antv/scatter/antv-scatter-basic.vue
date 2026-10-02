<script setup>
const width = 600
const height = 400
const size = 36
import { ref, onMounted } from 'vue'
import { Scatter } from '@antv/g2plot'

const containerRef = ref(null)

onMounted(() => {
  const data = Array.from({ length: 60 }, (_, i) => ({
    x: Math.floor(Math.random() * 100),
    y: Math.floor(Math.random() * 100),
    size: Math.floor(Math.random() * 20) + 5,
    group: i % 2 === 0 ? 'A' : 'B',
  }))

  const scatter = new Scatter(containerRef.value, {
    data,
    xField: 'x',
    yField: 'y',
    colorField: 'group',
    sizeField: 'size',
    size: [4, 12],
    shape: 'circle',
    pointStyle: {
      stroke: '#fff',
      lineWidth: 1,
    },
    yAxis: {
      nice: true,
      line: { style: { stroke: '#aaa' } },
    },
    xAxis: {
      grid: { line: { style: { stroke: '#eee' } } },
    },
  })

  scatter.render()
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
