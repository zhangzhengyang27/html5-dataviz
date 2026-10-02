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
    globe: {
      displacementTexture: '/echarts-data/data-gl/asset/bathymetry_bw_composite_4k.jpg',
      displacementScale: 0.1,
      displacementQuality: 'ultra',
      shading: 'realistic',
      realisticMaterial: {
        roughness: 0.8,
        metalness: 0,
      },
      postEffect: {
        enable: true,
        SSAO: {
          enable: true,
          radius: 2,
          intensity: 1.5,
          quality: 'high',
        },
      },
      temporalSuperSampling: {
        enable: true,
      },
      light: {
        ambient: {
          intensity: 0,
        },
        main: {
          intensity: 1,
          shadow: true,
        },
        ambientCubemap: {
          texture: ROOT_PATH + '/data-gl/asset/pisa.hdr',
          exposure: 1,
          diffuseIntensity: 0.2,
        },
      },
      viewControl: {
        autoRotate: false,
      },
      debug: {
        wireframe: {
          show: true,
        },
      },
    },
    series: [],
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
