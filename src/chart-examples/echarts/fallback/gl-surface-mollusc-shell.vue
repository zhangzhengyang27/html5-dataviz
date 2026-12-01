<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" gl />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

// 由 JSON 兜底条目转换（option）：官方脚本原样执行，$ 垫片桥接 $.get 取数语义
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
    option = {
        tooltip: {},
        visualMap: {
            show: false,
            dimension: 2,
            min: -5,
            max: 0,
            inRange: {
                color: [
                    '#313695',
                    '#4575b4',
                    '#74add1',
                    '#abd9e9',
                    '#e0f3f8',
                    '#ffffbf',
                    '#fee090',
                    '#fdae61',
                    '#f46d43',
                    '#d73027',
                    '#a50026'
                ]
            }
        },
        xAxis3D: {},
        yAxis3D: {},
        zAxis3D: {},
        grid3D: {
            show: true,
            postEffect: {
                enable: true
            },
            temporalSuperSampling: {
                enable: true
            },
            light: {
                main: {
                    intensity: 3,
                    shadow: true
                },
                ambient: {
                    intensity: 0
                },
                ambientCubemap: {
                    texture: ROOT_PATH + '/data-gl/asset/canyon.hdr',
                    exposure: 2,
                    diffuseIntensity: 1,
                    specularIntensity: 1
                }
            }
        },
        series: [
            {
                type: 'surface',
                parametric: true,
                wireframe: {
                    show: false
                },
                shading: 'realistic',
                realisticMaterial: {
                    roughness: 0.4,
                    metalness: 0
                },
                parametricEquation: {
                    u: {
                        min: -Math.PI,
                        max: Math.PI,
                        step: Math.PI / 40
                    },
                    v: {
                        min: -15,
                        max: 6,
                        step: 0.21
                    },
                    x: function (u, v) {
                        return Math.pow(1.16, v) * Math.cos(v) * (1 + Math.cos(u));
                    },
                    y: function (u, v) {
                        return -Math.pow(1.16, v) * Math.sin(v) * (1 + Math.cos(u));
                    },
                    z: function (u, v) {
                        return -2 * Math.pow(1.16, v) * (1 + Math.sin(u));
                    }
                }
            }
        ]
    };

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
