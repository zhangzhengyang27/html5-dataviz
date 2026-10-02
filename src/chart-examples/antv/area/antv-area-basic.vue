<script setup>
const width = 600
const height = 400
const size = 36
import { ref, onMounted } from 'vue'
import { Area } from '@antv/g2plot'

const containerRef = ref(null)

onMounted(() => {
  const data = [
    { date: '2018', value: 100 },
    { date: '2019', value: 150 },
    { date: '2020', value: 120 },
    { date: '2021', value: 210 },
    { date: '2022', value: 180 },
    { date: '2023', value: 260 },
    { date: '2024', value: 300 },
  ]

  const area = new Area(containerRef.value, {
    data,
    xField: 'date',
    yField: 'value',
    smooth: true,
    color: '#6366f1',
    areaStyle: () => {
      return { fill: 'l(270) 0:#ffffff 1:#6366f1' }
    },
  })

  area.render()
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
