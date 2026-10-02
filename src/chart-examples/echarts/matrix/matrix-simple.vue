<template>
  <div class="demo-container">
    <EChartDemo :option="option" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

// 等待 v-chart 子组件挂载完成，确保 chartRef 可用
const option = {
  matrix: {
    x: {
      data: [
        {
          value: 'A',
          children: [
            'A1',
            'A2',
            {
              value: 'A3',
              children: ['A31', 'A32'],
            },
          ],
        },
      ],
    },
    y: {
      data: ['U', 'V'],
    },
    top: 150,
    bottom: 150,
  },
  visualMap: {
    type: 'continuous',
    min: 0,
    max: 80,
    top: 'middle',
    dimension: 2,
    calculable: true,
  },
  series: {
    type: 'heatmap',
    coordinateSystem: 'matrix',
    data: [
      ['A1', 'U', 10],
      ['A1', 'V', 20],
      ['A2', 'U', 30],
      ['A2', 'V', 40],
      ['A31', 'U', 50],
      ['A3', 'V', 60],
    ],
    label: {
      show: true,
    },
  },
}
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
</style>
