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
    var indices = {
        name: 0,
        group: 1,
        id: 16
    };
    var schema = [
        { name: 'name', index: 0 },
        { name: 'group', index: 1 },
        { name: 'protein', index: 2 },
        { name: 'calcium', index: 3 },
        { name: 'sodium', index: 4 },
        { name: 'fiber', index: 5 },
        { name: 'vitaminc', index: 6 },
        { name: 'potassium', index: 7 },
        { name: 'carbohydrate', index: 8 },
        { name: 'sugars', index: 9 },
        { name: 'fat', index: 10 },
        { name: 'water', index: 11 },
        { name: 'calories', index: 12 },
        { name: 'saturated', index: 13 },
        { name: 'monounsat', index: 14 },
        { name: 'polyunsat', index: 15 },
        { name: 'id', index: 16 }
    ];
    var data;
    var fieldIndices = schema.reduce(function (obj, item) {
        obj[item.name] = item.index;
        return obj;
    }, {});
    var groupCategories = [];
    var groupColors = [];
    var data;
    var fieldNames = schema.map(function (item) {
        return item.name;
    });
    fieldNames = fieldNames.slice(2, fieldNames.length - 2);
    function getMaxOnExtent(data) {
        var colorMax = -Infinity;
        var symbolSizeMax = -Infinity;
        for (var i = 0; i < data.length; i++) {
            var item = data[i];
            var colorVal = item[fieldIndices[config.color]];
            var symbolSizeVal = item[fieldIndices[config.symbolSize]];
            colorMax = Math.max(colorVal, colorMax);
            symbolSizeMax = Math.max(symbolSizeVal, symbolSizeMax);
        }
        return {
            color: colorMax,
            symbolSize: symbolSizeMax
        };
    }
    var config = (app.config = {
        xAxis3D: 'protein',
        yAxis3D: 'fiber',
        zAxis3D: 'sodium',
        color: 'fiber',
        symbolSize: 'vitaminc',
        onChange: function () {
            var max = getMaxOnExtent(data);
            if (data) {
                myChart.setOption({
                    visualMap: [
                        {
                            max: max.color / 2
                        },
                        {
                            max: max.symbolSize / 2
                        }
                    ],
                    xAxis3D: {
                        name: config.xAxis3D
                    },
                    yAxis3D: {
                        name: config.yAxis3D
                    },
                    zAxis3D: {
                        name: config.zAxis3D
                    },
                    series: {
                        dimensions: [
                            config.xAxis3D,
                            config.yAxis3D,
                            config.yAxis3D,
                            config.color,
                            config.symbolSiz
                        ],
                        data: data.map(function (item, idx) {
                            return [
                                item[fieldIndices[config.xAxis3D]],
                                item[fieldIndices[config.yAxis3D]],
                                item[fieldIndices[config.zAxis3D]],
                                item[fieldIndices[config.color]],
                                item[fieldIndices[config.symbolSize]],
                                idx
                            ];
                        })
                    }
                });
            }
        }
    });
    app.configParameters = {};
    ['xAxis3D', 'yAxis3D', 'zAxis3D', 'color', 'symbolSize'].forEach(function (fieldName) {
        app.configParameters[fieldName] = {
            options: fieldNames
        };
    });
    fetch('/echarts-data/data/asset/data/nutrients.json').then(r => r.json()).then(function (_data) {
        data = _data;
        var max = getMaxOnExtent(data);
        myChart.setOption({
            tooltip: {},
            visualMap: [
                {
                    top: 10,
                    calculable: true,
                    dimension: 3,
                    max: max.color / 2,
                    inRange: {
                        color: [
                            '#1710c0',
                            '#0b9df0',
                            '#00fea8',
                            '#00ff0d',
                            '#f5f811',
                            '#f09a09',
                            '#fe0300'
                        ]
                    },
                    textStyle: {
                        color: '#fff'
                    }
                },
                {
                    bottom: 10,
                    calculable: true,
                    dimension: 4,
                    max: max.symbolSize / 2,
                    inRange: {
                        symbolSize: [10, 40]
                    },
                    textStyle: {
                        color: '#fff'
                    }
                }
            ],
            xAxis3D: {
                name: config.xAxis3D,
                type: 'value'
            },
            yAxis3D: {
                name: config.yAxis3D,
                type: 'value'
            },
            zAxis3D: {
                name: config.zAxis3D,
                type: 'value'
            },
            grid3D: {
                axisLine: {
                    lineStyle: {
                        color: '#fff'
                    }
                },
                axisPointer: {
                    lineStyle: {
                        color: '#ffbd67'
                    }
                },
                viewControl: {
                // autoRotate: true
                // projection: 'orthographic'
                }
            },
            series: [
                {
                    type: 'scatter3D',
                    dimensions: [
                        config.xAxis3D,
                        config.yAxis3D,
                        config.yAxis3D,
                        config.color,
                        config.symbolSiz
                    ],
                    data: data.map(function (item, idx) {
                        return [
                            item[fieldIndices[config.xAxis3D]],
                            item[fieldIndices[config.yAxis3D]],
                            item[fieldIndices[config.zAxis3D]],
                            item[fieldIndices[config.color]],
                            item[fieldIndices[config.symbolSize]],
                            idx
                        ];
                    }),
                    symbolSize: 12,
                    // symbol: 'triangle',
                    itemStyle: {
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.8)'
                    },
                    emphasis: {
                        itemStyle: {
                            color: '#fff'
                        }
                    }
                }
            ]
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
