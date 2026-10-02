<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" gl />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const ROOT_PATH = '/echarts-data'
  const option = {
    backgroundColor: '#000',
    globe: {
      baseTexture: '/echarts-data/data-gl/asset/world.topo.bathy.200401.jpg',
      heightTexture: '/echarts-data/data-gl/asset/bathymetry_bw_composite_4k.jpg',
      displacementScale: 0.2,
      shading: 'realistic',
      environment: '/echarts-data/data-gl/asset/starfield.jpg',
      realisticMaterial: {
        roughness: '/echarts-data/asset/get/s/data-1497599804873-H1SHkG-mZ.jpg',
        metalness: '/echarts-data/asset/get/s/data-1497599800643-BJbHyGWQW.jpg',
        textureTiling: [8, 4],
      },
      postEffect: {
        enable: true,
      },
      viewControl: {
        autoRotate: false,
      },
      light: {
        main: {
          intensity: 2,
          shadow: true,
        },
        ambientCubemap: {
          texture: ROOT_PATH + '/data-gl/asset/pisa.hdr',
          exposure: 2,
          diffuseIntensity: 2,
          specularIntensity: 2,
        },
      },
    },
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
