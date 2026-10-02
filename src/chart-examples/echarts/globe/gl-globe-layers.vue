<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" gl />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const option = {
    backgroundColor: '#000',
    globe: {
      baseTexture: '/echarts-data/data-gl/asset/earth.jpg',
      heightTexture: '/echarts-data/data-gl/asset/bathymetry_bw_composite_4k.jpg',
      displacementScale: 0.1,
      shading: 'lambert',
      environment: '/echarts-data/data-gl/asset/starfield.jpg',
      light: {
        ambient: {
          intensity: 0.1,
        },
        main: {
          intensity: 1.5,
        },
      },
      layers: [
        {
          type: 'blend',
          blendTo: 'emission',
          texture: '/echarts-data/data-gl/asset/night.jpg',
        },
        {
          type: 'overlay',
          texture: '/echarts-data/data-gl/asset/clouds.png',
          shading: 'lambert',
          distance: 5,
        },
      ],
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
