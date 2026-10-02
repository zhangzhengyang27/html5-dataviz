<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

async function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const world_geo = await ctx.fetchJson('/data/asset/geo/world.json')
  ctx.echarts.registerMap('world', world_geo)

  const ROOT_PATH = '/echarts-data'
  var CHUNK_COUNT = 32
  function fetchData(idx) {
    if (idx >= CHUNK_COUNT) {
      return
    }
    var dataURL = ROOT_PATH + '/data/asset/data/links-ny/links_ny_' + idx + '.bin'
    fetch(dataURL)
      .then((response) => response.arrayBuffer())
      .then((response) => {
        var rawData = new Float32Array(response)
        var data = new Float64Array(rawData.length - 2)
        var offsetX = rawData[0]
        var offsetY = rawData[1]
        var off = 0
        for (var i = 2; i < rawData.length;) {
          var count = rawData[i++]
          data[off++] = count
          for (var k = 0; k < count; k++) {
            var x = rawData[i++] + offsetX
            var y = rawData[i++] + offsetY
            data[off++] = x
            data[off++] = y
          }
        }
        ctx.myChart.appendData({
          seriesIndex: 0,
          data: data,
        })
        fetchData(idx + 1)
      })
  }
  const option = {
    progressive: 20000,
    backgroundColor: '#111',
    geo: {
      center: [-74.04327099998152, 40.86737600240287],
      zoom: 360,
      map: 'world',
      roam: true,
      silent: true,
      itemStyle: {
        color: 'transparent',
        borderColor: 'rgba(255,255,255,0.1)',
        borderWidth: 1,
      },
    },
    series: [
      {
        type: 'lines',
        coordinateSystem: 'geo',
        blendMode: 'lighter',
        dimensions: ['value'],
        data: new Float64Array(),
        polyline: true,
        large: true,
        lineStyle: {
          color: 'orange',
          width: 0.5,
          opacity: 0.3,
        },
      },
    ],
  }
  ctx.setOption(option)
  fetchData(0)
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
