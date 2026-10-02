<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" gl />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

async function onReady(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const ROOT_PATH = '/echarts-data'
  ctx.fetchJson('/data-gl/asset/data/buildings.json').then(function (buildingsGeoJSON) {
    ctx.echarts.registerMap('buildings', buildingsGeoJSON)
    var regions = buildingsGeoJSON.features.map(function (feature) {
      return {
        name: feature.properties.name,
        value: Math.max(Math.sqrt(feature.properties.height), 0.1),
        height: Math.max(Math.sqrt(feature.properties.height), 0.1),
      }
    })
    ctx.setOption({
      series: [
        {
          type: 'map3D',
          map: 'buildings',
          shading: 'realistic',
          realisticMaterial: {
            roughness: 0.6,
            textureTiling: 20,
            detailTexture: '/echarts-data/data-gl/asset/woods.jpg',
          },
          postEffect: {
            enable: true,
            bloom: {
              enable: false,
            },
            SSAO: {
              enable: true,
              quality: 'medium',
              radius: 10,
              intensity: 1.2,
            },
            depthOfField: {
              enable: false,
              focalRange: 5,
              fstop: 1,
              blurRadius: 6,
            },
          },
          groundPlane: {
            show: true,
            color: '#333',
          },
          light: {
            main: {
              intensity: 6,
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
              diffuseIntensity: 1,
              specularIntensity: 1,
            },
          },
          viewControl: {
            minBeta: -360,
            maxBeta: 360,
          },
          itemStyle: {
            areaColor: '#666',
          },
          label: {
            color: 'white',
          },
          silent: true,
          instancing: true,
          boxWidth: 200,
          boxHeight: 1,
          data: regions,
        },
      ],
    })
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
