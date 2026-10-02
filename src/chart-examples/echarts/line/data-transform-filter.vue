<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

async function onReady(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  let option
  ctx.fetchJson('/data/asset/data/life-expectancy-table.json').then(function (_rawData) {
    run(_rawData)
  })
  function run(_rawData) {
    option = {
      dataset: [
        {
          id: 'dataset_raw',
          source: _rawData,
        },
        {
          id: 'dataset_since_1950_of_germany',
          fromDatasetId: 'dataset_raw',
          transform: {
            type: 'filter',
            config: {
              and: [
                { dimension: 'Year', gte: 1950 },
                { dimension: 'Country', '=': 'Germany' },
              ],
            },
          },
        },
        {
          id: 'dataset_since_1950_of_france',
          fromDatasetId: 'dataset_raw',
          transform: {
            type: 'filter',
            config: {
              and: [
                { dimension: 'Year', gte: 1950 },
                { dimension: 'Country', '=': 'France' },
              ],
            },
          },
        },
      ],
      title: {
        text: 'Income of Germany and France since 1950',
      },
      tooltip: {
        trigger: 'axis',
      },
      xAxis: {
        type: 'category',
        nameLocation: 'middle',
      },
      yAxis: {
        name: 'Income',
      },
      series: [
        {
          type: 'line',
          datasetId: 'dataset_since_1950_of_germany',
          showSymbol: false,
          encode: {
            x: 'Year',
            y: 'Income',
            itemName: 'Year',
            tooltip: ['Income'],
          },
        },
        {
          type: 'line',
          datasetId: 'dataset_since_1950_of_france',
          showSymbol: false,
          encode: {
            x: 'Year',
            y: 'Income',
            itemName: 'Year',
            tooltip: ['Income'],
          },
        },
      ],
    }
    ctx.setOption(option)
  }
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
