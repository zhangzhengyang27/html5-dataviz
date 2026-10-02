<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const data = [
    {
      fixed: true,
      x: ctx.myChart.getWidth() / 2,
      y: ctx.myChart.getHeight() / 2,
      symbolSize: 20,
      id: '-1',
    },
  ]
  const edges = []
  const option = {
    series: [
      {
        type: 'graph',
        layout: 'force',
        animation: false,
        data: data,
        force: {
          // initLayout: 'circular'
          // gravity: 0
          repulsion: 100,
          edgeLength: 5,
        },
        edges: edges,
      },
    ],
  }
  ctx.setOption(option)
  const timer = setInterval(function () {
    data.push({
      id: data.length + '',
    })
    var source = Math.round((data.length - 1) * Math.random())
    var target = Math.round((data.length - 1) * Math.random())
    if (source !== target) {
      edges.push({
        source: source,
        target: target,
      })
    }
    ctx.setOption({
      series: [
        {
          roam: true,
          data: data,
          edges: edges,
        },
      ],
    })
    // console.log('nodes: ' + data.length);
    // console.log('links: ' + data.length);
  }, 200)

  return () => clearInterval(timer)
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
