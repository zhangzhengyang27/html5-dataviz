<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" gl />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  function createNodes(widthCount, heightCount) {
    var nodes = []
    for (var i = 0; i < widthCount; i++) {
      for (var j = 0; j < heightCount; j++) {
        nodes.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          value: 1,
        })
      }
    }
    return nodes
  }
  function createEdges(widthCount, heightCount) {
    var edges = []
    for (var i = 0; i < widthCount; i++) {
      for (var j = 0; j < heightCount; j++) {
        if (i < widthCount - 1) {
          edges.push({
            source: i + j * widthCount,
            target: i + 1 + j * widthCount,
            value: 1,
          })
        }
        if (j < heightCount - 1) {
          edges.push({
            source: i + j * widthCount,
            target: i + (j + 1) * widthCount,
            value: 1,
          })
        }
      }
    }
    return edges
  }
  var nodes = createNodes(50, 50)
  var edges = createEdges(50, 50)
  const option = {
    series: [
      {
        type: 'graphGL',
        nodes: nodes,
        edges: edges,
        itemStyle: {
          color: 'rgba(255,255,255,0.8)',
        },
        lineStyle: {
          color: 'rgba(255,255,255,0.8)',
          width: 3,
        },
        forceAtlas2: {
          steps: 5,
          jitterTolerence: 10,
          edgeWeightInfluence: 4,
        },
      },
    ],
  }
  ctx.setOption(option)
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
