<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" gl />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

// 由 JSON 兜底条目转换（api-async）：官方脚本原样执行，$ 垫片桥接 $.get 取数语义
const onReady = async ({ myChart, echarts, fetchJson, registerMap, registerTransform, loadScript }) => {
  // requiresGl：GL 系列注册须先于图表实例创建
  await import('echarts-gl')
  const $ = {
    // 官方脚本两种形态：$.get(url, cb) 回调 与 $.get(url).done(fn) 链式——统一桥接 fetchJson
    get: (url, cb) => {
      const p = fetchJson(url)
        .then((res) => cb && cb(res))
        .catch((err) => console.error('[fetch]', url, err))
      p.done = (fn) => p.then(fn)
      return p
    },
  }
  var option
  await (async () => {
    var uploadedDataURL = '/echarts-data/data-gl/asset/data/flights.json';
    myChart.showLoading();
    fetch(uploadedDataURL).then(r => r.json()).then(function (data) {
        myChart.hideLoading();
        function getAirportCoord(idx) {
            return [data.airports[idx][3], data.airports[idx][4]];
        }
        var routes = data.routes.map(function (airline) {
            return [getAirportCoord(airline[1]), getAirportCoord(airline[2])];
        });
        myChart.setOption({
            geo3D: {
                map: 'world',
                shading: 'realistic',
                silent: true,
                environment: '#333',
                realisticMaterial: {
                    roughness: 0.8,
                    metalness: 0
                },
                postEffect: {
                    enable: true
                },
                groundPlane: {
                    show: false
                },
                light: {
                    main: {
                        intensity: 1,
                        alpha: 30
                    },
                    ambient: {
                        intensity: 0
                    }
                },
                viewControl: {
                    distance: 70,
                    alpha: 89,
                    panMouseButton: 'left',
                    rotateMouseButton: 'right'
                },
                itemStyle: {
                    color: '#000'
                },
                regionHeight: 0.5
            },
            series: [
                {
                    type: 'lines3D',
                    coordinateSystem: 'geo3D',
                    effect: {
                        show: true,
                        trailWidth: 1,
                        trailOpacity: 0.5,
                        trailLength: 0.2,
                        constantSpeed: 5
                    },
                    blendMode: 'lighter',
                    lineStyle: {
                        width: 0.2,
                        opacity: 0.05
                    },
                    data: routes
                }
            ]
        });
        window.addEventListener('keydown', function () {
            myChart.dispatchAction({
                type: 'lines3DToggleEffect',
                seriesIndex: 0
            });
        });
    });

  })()
  if (typeof option !== 'undefined' && option !== null && typeof option.then !== 'function') {
    myChart.setOption(option)
  }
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
