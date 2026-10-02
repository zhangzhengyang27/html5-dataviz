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

  let option
  const ROOT_PATH = '/echarts-data'
  ctx.fetchJson('/data-gl/asset/data/alcohol.json').then(function (data) {
    var regionData = data.map(function (item) {
      return {
        name: item[0],
        height: Math.pow(item[1], 0.2) + 1,
      }
    })
    option = {
      series: [
        {
          type: 'map3D',
          map: 'world',
          shading: 'realistic',
          realisticMaterial: {
            roughness: '/echarts-data/data-gl/asset/wood/roughness.jpg',
            normalTexture: '/echarts-data/data-gl/asset/wood/normal.jpg',
            detailTexture: '/echarts-data/data-gl/asset/wood/diffuse.jpg',
            textureTiling: [2, 2],
          },
          postEffect: {
            enable: true,
            SSAO: {
              enable: true,
              radius: 3,
              intensity: 1.4,
              quality: 'high',
            },
          },
          light: {
            main: {
              intensity: 2,
              shadow: true,
              shadowQuality: 'high',
              alpha: 150,
              beta: 0,
            },
            ambient: {
              intensity: 0,
            },
            ambientCubemap: {
              diffuseIntensity: 2,
              specularIntensity: 2,
              texture: ROOT_PATH + '/data-gl/asset/canyon.hdr',
            },
          },
          viewControl: {
            alpha: 89,
            rotateMouseButton: 'right',
            panMouseButton: 'left',
            distance: 80,
          },
          groundPlane: {
            show: true,
            color: '#333',
            realisticMaterial: {
              roughness: '/echarts-data/data-gl/asset/redbricks/roughness.jpg',
              normalTexture: '/echarts-data/data-gl/asset/redbricks/normal.jpg',
              detailTexture: '/echarts-data/data-gl/asset/redbricks/diffuse.jpg',
              textureTiling: [8, 4],
            },
          },
          data: regionData,
        },
      ],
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
