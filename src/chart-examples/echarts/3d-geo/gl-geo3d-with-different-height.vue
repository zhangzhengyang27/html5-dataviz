<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" gl />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

async function onReady(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const world_geo = await ctx.fetchJson('/data/asset/geo/world.json')
  ctx.echarts.registerMap('world', world_geo)

  const ROOT_PATH = '/echarts-data'
  ctx.fetchJson('/data-gl/asset/data/world-population.json').then(function (populationData) {
    var max = -Infinity
    var min = Infinity
    populationData.forEach(function (item) {
      max = Math.max(Math.log(item.value), max)
      min = Math.min(Math.log(item.value), min)
    })
    var regions = populationData.map(function (item) {
      return {
        name: item.name,
        height: ((Math.log(item.value) - min) / (max - min)) * 3,
      }
    })
    const option = {
      backgroundColor: '#cdcfd5',
      geo3D: {
        map: 'world',
        shading: 'lambert',
        lambertMaterial: {
          detailTexture: '/echarts-data/data-gl/asset/woods.jpg',
          textureTiling: 20,
        },
        postEffect: {
          enable: true,
          SSAO: {
            enable: true,
            radius: 3,
            quality: 'high',
          },
        },
        groundPlane: {
          show: true,
        },
        light: {
          main: {
            intensity: 1,
            shadow: true,
            shadowQuality: 'high',
            alpha: 30,
          },
          ambient: {
            intensity: 0,
          },
          ambientCubemap: {
            texture: ROOT_PATH + '/data-gl/asset/canyon.hdr',
            exposure: 2,
            diffuseIntensity: 0.3,
          },
        },
        viewControl: {
          distance: 50,
        },
        regionHeight: 0.5,
        regions: regions,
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
