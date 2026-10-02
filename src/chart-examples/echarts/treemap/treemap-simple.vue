<template>
  <div class="demo-container">
    <EChartDemo :option="option" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

// 等待 v-chart 子组件挂载完成，确保 chartRef 可用
const option = {
  series: [
    {
      type: 'treemap',
      data: [
        {
          name: 'nodeA', // First tree
          value: 10,
          children: [
            {
              name: 'nodeAa', // First leaf of first tree
              value: 4,
            },
            {
              name: 'nodeAb', // Second leaf of first tree
              value: 6,
            },
          ],
        },
        {
          name: 'nodeB', // Second tree
          value: 20,
          children: [
            {
              name: 'nodeBa', // Son of first tree
              value: 20,
              children: [
                {
                  name: 'nodeBa1', // Granson of first tree
                  value: 20,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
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
