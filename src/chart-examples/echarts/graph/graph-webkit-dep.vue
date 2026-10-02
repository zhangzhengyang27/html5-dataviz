<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  let option
  ctx.myChart.showLoading()
  ctx.myChart.showLoading()
  ctx.fetchJson('/data/asset/data/webkit-dep.json').then(function (webkitDep) {
    ctx.myChart.hideLoading()
    option = {
      legend: {
        data: ['HTMLElement', 'WebGL', 'SVG', 'CSS', 'Other'],
      },
      series: [
        {
          type: 'graph',
          layout: 'force',
          animation: false,
          roam: true,
          roamTrigger: 'global',
          scaleLimit: {
            max: 8,
            min: 0.5,
          },
          label: {
            position: 'right',
            formatter: '{b}',
          },
          draggable: true,
          data: webkitDep.nodes.map(function (node, idx) {
            node.id = idx
            return node
          }),
          categories: webkitDep.categories,
          force: {
            edgeLength: 5,
            repulsion: 20,
            gravity: 0.2,
          },
          edges: webkitDep.links,
        },
      ],
      thumbnail: {
        width: '15%',
        height: '15%',
        windowStyle: {
          color: 'rgba(140, 212, 250, 0.5)',
          borderColor: 'rgba(30, 64, 175, 0.7)',
          opacity: 1,
        },
      },
    }
    ctx.setOption(option)
  })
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
