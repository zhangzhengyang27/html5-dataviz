<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" />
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
    .done(function () {
        var noise = new SimplexNoise(Math.random);
        function generateData(theta, min, max) {
            var data = [];
            for (var i = 0; i <= 50; i++) {
                for (var j = 0; j <= 50; j++) {
                    var value = noise.noise2D(i / 20, j / 20);
                    valMax = Math.max(valMax, value);
                    valMin = Math.min(valMin, value);
                    data.push([i, j, value * 2 + 4]);
                }
            }
            return data;
        }
        var valMin = Infinity;
        var valMax = -Infinity;
        var data = generateData(2, -5, 5);
        console.log(valMin, valMax);
        myChart.setOption((option = {
            visualMap: {
                show: false,
                min: 2,
                max: 6,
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
            xAxis3D: {
                type: 'value'
            },
            yAxis3D: {
                type: 'value'
            },
            zAxis3D: {
                type: 'value',
                max: 10,
                min: 0
            },
            grid3D: {
                axisLine: {
                    lineStyle: { color: '#fff' }
                },
                axisPointer: {
                    lineStyle: { color: '#fff' }
                },
                viewControl: {
                // autoRotate: true
                },
                light: {
                    main: {
                        shadow: true,
                        quality: 'ultra',
                        intensity: 1.5
                    }
                }
            },
            series: [
                {
                    type: 'bar3D',
                    data: data,
                    shading: 'lambert',
                    label: {
                        formatter: function (param) {
                            return param.value[2].toFixed(1);
                        }
                    }
                }
            ]
        }));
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
