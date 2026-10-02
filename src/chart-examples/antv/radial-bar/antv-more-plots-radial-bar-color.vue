<script setup>
const width = 600
const height = 400
const size = 36
import { ref, onMounted } from 'vue'
import { RadialBar } from '@antv/g2plot'

const chartRef = ref(null)

onMounted(() => {
  const data = [
    { name: 'X6', star: 297 },
    { name: 'G', star: 506 },
    { name: 'AVA', star: 805 },
    { name: 'G2Plot', star: 1478 },
    { name: 'L7', star: 2029 },
    { name: 'G6', star: 7100 },
    { name: 'F2', star: 7346 },
    { name: 'G2', star: 10178 },
  ]

  const chart = new RadialBar(chartRef.value, {
    data,
    xField: 'name',
    yField: 'star',
    maxAngle: 270, //最大旋转角度,
    radius: 0.8,
    innerRadius: 0.2,
    tooltip: {
      formatter: (datum) => {
        return { name: 'star数', value: datum.star }
      },
    },
    colorField: 'star',
    color: ({ star }) => {
      if (star > 10000) {
        return '#36c361'
      } else if (star > 1000) {
        return '#2194ff'
      }
      return '#ff4d4f'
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
