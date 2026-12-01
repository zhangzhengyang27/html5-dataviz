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
    fetch('/echarts-data/data-gl/asset/data/population.json').then(r => r.json()).then(function (data) {
        data = data
            .filter(function (dataItem) {
            return dataItem[2] > 0;
        })
            .map(function (dataItem) {
            return [dataItem[0], dataItem[1], Math.sqrt(dataItem[2])];
        });
        option = {
            backgroundColor: '#000',
            globe: {
                baseTexture: '/echarts-data/data-gl/asset/world.topo.bathy.200401.jpg',
                heightTexture: '/echarts-data/data-gl/asset/world.topo.bathy.200401.jpg',
                shading: 'lambert',
                environment: '/echarts-data/data-gl/asset/starfield.jpg',
                light: {
                    main: {
                        intensity: 2
                    }
                },
                viewControl: {
                    autoRotate: false
                }
            },
            visualMap: {
                max: 40,
                calculable: true,
                realtime: false,
                inRange: {
                    colorLightness: [0.2, 0.9]
                },
                textStyle: {
                    color: '#fff'
                },
                controller: {
                    inRange: {
                        color: 'orange'
                    }
                },
                outOfRange: {
                    colorAlpha: 0
                }
            },
            series: [
                {
                    type: 'bar3D',
                    coordinateSystem: 'globe',
                    data: data,
                    barSize: 0.6,
                    minHeight: 0.2,
                    silent: true,
                    itemStyle: {
                        color: 'orange'
                    }
                }
            ]
        };
        myChart.setOption(option);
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
