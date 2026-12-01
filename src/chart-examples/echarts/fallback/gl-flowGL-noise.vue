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
    (function () {
        var noise = new SimplexNoise(Math.random);
        var noise2 = new SimplexNoise(Math.random);
        function generateData() {
            var data = [];
            for (var i = 0; i <= 50; i++) {
                for (var j = 0; j <= 50; j++) {
                    var dx = noise.noise2D(i / 30, j / 30);
                    var dy = noise2.noise2D(i / 30, j / 30);
                    var mag = Math.sqrt(dx * dx + dy * dy);
                    valMax = Math.max(valMax, mag);
                    valMin = Math.min(valMin, mag);
                    data.push([i, j, dx, dy, mag]);
                }
            }
            return data;
        }
        var valMin = Infinity;
        var valMax = -Infinity;
        var data = generateData();
        myChart.setOption({
            visualMap: {
                show: false,
                min: valMin,
                max: valMax,
                dimension: 4,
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
            xAxis: {
                type: 'value',
                axisLine: {
                    lineStyle: {
                        color: '#fff'
                    }
                },
                splitLine: {
                    show: false,
                    lineStyle: {
                        color: 'rgba(255,255,255,0.2)'
                    }
                }
            },
            yAxis: {
                type: 'value',
                axisLine: {
                    lineStyle: {
                        color: '#fff'
                    }
                },
                splitLine: {
                    show: false,
                    lineStyle: {
                        color: 'rgba(255,255,255,0.2)'
                    }
                }
            },
            series: [
                {
                    type: 'flowGL',
                    data: data,
                    particleDensity: 64,
                    particleSize: 5,
                    itemStyle: {
                        opacity: 0.5
                    }
                },
                {
                    type: 'custom',
                    data: data,
                    encode: {
                        x: 0,
                        y: 0
                    },
                    renderItem: function (params, api) {
                        var x = api.value(0), y = api.value(1), dx = api.value(2), dy = api.value(3);
                        var start = api.coord([x - dx / 2, y - dy / 2]);
                        var end = api.coord([x + dx / 2, y + dy / 2]);
                        return {
                            type: 'line',
                            shape: {
                                x1: start[0],
                                y1: start[1],
                                x2: end[0],
                                y2: end[1]
                            },
                            style: {
                                lineWidth: 2,
                                stroke: '#fff',
                                opacity: 0.2
                            }
                        };
                    }
                }
            ]
        });
    })();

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
