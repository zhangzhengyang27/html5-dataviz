<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" gl />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

async function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const world_geo = await ctx.fetchJson('/data/asset/geo/world.json')
  ctx.echarts.registerMap('world', world_geo)

  const ROOT_PATH = '/echarts-data'
  const option = {
    geo3D: {
      map: 'world',
      lambertMaterial: {
        baseTexture: '/echarts-data/data-gl/asset/woods.jpg',
        textureTiling: 10,
      },
      postEffect: {
        enable: true,
        SSAO: {
          enable: true,
          radius: 1,
        },
      },
      groundPlane: {
        show: true,
      },
      light: {
        main: {
          intensity: 1,
          shadow: true,
        },
        ambientCubemap: {
          texture: ROOT_PATH + '/data-gl/asset/canyon.hdr',
        },
      },
      viewControl: {
        distance: 50,
      },
      itemStyle: {
        borderColor: '#000',
        borderWidth: 0.5,
      },
      boxHeight: 1.0,
    },
  }
  ctx.setOption(option)
  ctx.myChart.on('click', function () {
    alert('click')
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
