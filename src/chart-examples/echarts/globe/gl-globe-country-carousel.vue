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
  var canvas = document.createElement('canvas')
  var mapChart = ctx.echarts.init(canvas, null, {
    width: 2048,
    height: 1024,
  })
  mapChart.setOption({
    backgroundColor: '#999',
    geo: {
      type: 'map',
      map: 'world',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      boundingCoords: [
        [-180, 90],
        [180, -90],
      ],
      silent: true,
      itemStyle: {
        borderColor: '#000',
      },
      label: {
        color: '#fff',
        fontSize: 40,
      },
    },
  })
  const option = {
    globe: {
      baseTexture: mapChart,
      heightTexture: '/echarts-data/data-gl/asset/bathymetry_bw_composite_4k.jpg',
      displacementScale: 0.1,
      shading: 'realistic',
      realisticMaterial: {
        roughness: 0.8,
        metalness: 0,
      },
      postEffect: {
        enable: true,
      },
      temporalSuperSampling: {
        enable: true,
      },
      light: {
        ambient: {
          intensity: 0,
        },
        main: {
          intensity: 2,
          shadow: true,
        },
        ambientCubemap: {
          texture: ROOT_PATH + '/data-gl/asset/lake.hdr',
          exposure: 1,
          diffuseIntensity: 0.2,
        },
      },
      viewControl: {
        animationDurationUpdate: 1000,
        animationEasingUpdate: 'cubicInOut',
        targetCoord: [116.46, 39.92],
        autoRotate: false,
      },
    },
    series: [],
  }
  ctx.setOption(option)
  var regions = mapChart.getModel().getComponent('geo').coordinateSystem.regions
  const timer = setInterval(function () {
    var region = regions[Math.round(Math.random() * (regions.length - 1))]
    ctx.setOption({
      title: {
        left: 'center',
        top: 'center',
        text: region.name,
        textStyle: {
          fontSize: 40,
        },
      },
      globe: {
        viewControl: {
          targetCoord: region.center,
        },
      },
    })
    mapChart.setOption({
      geo: {
        regions: [
          {
            name: region.name,
            itemStyle: {
              normal: {
                areaColor: '#444',
              },
            },
          },
        ],
      },
    })
  }, 2000)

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
