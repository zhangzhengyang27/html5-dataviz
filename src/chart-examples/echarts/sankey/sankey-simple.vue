<template>
  <div class="demo-container">
    <EChartDemo :option="option" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

// 等待 v-chart 子组件挂载完成，确保 chartRef 可用
const option = {
  series: {
    type: 'sankey',
    layout: 'none',
    emphasis: {
      focus: 'adjacency',
    },
    data: [
      {
        name: 'a',
      },
      {
        name: 'b',
      },
      {
        name: 'a1',
      },
      {
        name: 'a2',
      },
      {
        name: 'b1',
      },
      {
        name: 'c',
      },
    ],
    links: [
      {
        source: 'a',
        target: 'a1',
        value: 5,
      },
      {
        source: 'a',
        target: 'a2',
        value: 3,
      },
      {
        source: 'b',
        target: 'b1',
        value: 8,
      },
      {
        source: 'a',
        target: 'b1',
        value: 3,
      },
      {
        source: 'b1',
        target: 'a1',
        value: 1,
      },
      {
        source: 'b1',
        target: 'c',
        value: 2,
      },
    ],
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
