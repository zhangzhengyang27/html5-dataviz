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
    fetch('/echarts-data/data/asset/data/life-expectancy-table.json').then(r => r.json()).then(function (data) {
        var sizeValue = '57%';
        var symbolSize = 2.5;
        option = {
            tooltip: {},
            grid3D: {
                width: '50%'
            },
            xAxis3D: {},
            yAxis3D: {},
            zAxis3D: {},
            grid: [
                { left: '50%', width: '20%', bottom: sizeValue },
                { left: '75%', width: '20%', bottom: sizeValue },
                { left: '50%', width: '20%', top: sizeValue },
                { left: '75%', width: '20%', top: sizeValue }
            ],
            xAxis: [
                {
                    type: 'value',
                    gridIndex: 0,
                    name: 'Income',
                    axisLabel: { rotate: 50, interval: 0 }
                },
                {
                    type: 'category',
                    gridIndex: 1,
                    name: 'Country',
                    boundaryGap: false,
                    axisLabel: { rotate: 50, interval: 0 }
                },
                {
                    type: 'value',
                    gridIndex: 2,
                    name: 'Income',
                    axisLabel: { rotate: 50, interval: 0 }
                },
                {
                    type: 'value',
                    gridIndex: 3,
                    name: 'Life Expectancy',
                    axisLabel: { rotate: 50, interval: 0 }
                }
            ],
            yAxis: [
                { type: 'value', gridIndex: 0, name: 'Life Expectancy' },
                { type: 'value', gridIndex: 1, name: 'Income' },
                { type: 'value', gridIndex: 2, name: 'Population' },
                { type: 'value', gridIndex: 3, name: 'Population' }
            ],
            dataset: {
                dimensions: [
                    'Income',
                    'Life Expectancy',
                    'Population',
                    'Country',
                    { name: 'Year', type: 'ordinal' }
                ],
                source: data
            },
            series: [
                {
                    type: 'scatter3D',
                    symbolSize: 3,
                    encode: {
                        x: 'Population',
                        y: 'Life Expectancy',
                        z: 'Income',
                        tooltip: [0, 1, 2, 3, 4]
                    }
                },
                {
                    type: 'scatter',
                    symbolSize: symbolSize,
                    xAxisIndex: 0,
                    yAxisIndex: 0,
                    encode: {
                        x: 'Income',
                        y: 'Life Expectancy',
                        tooltip: [0, 1, 2, 3, 4]
                    }
                },
                {
                    type: 'scatter',
                    symbolSize: symbolSize,
                    xAxisIndex: 1,
                    yAxisIndex: 1,
                    encode: {
                        x: 'Country',
                        y: 'Income',
                        tooltip: [0, 1, 2, 3, 4]
                    }
                },
                {
                    type: 'scatter',
                    symbolSize: symbolSize,
                    xAxisIndex: 2,
                    yAxisIndex: 2,
                    encode: {
                        x: 'Income',
                        y: 'Population',
                        tooltip: [0, 1, 2, 3, 4]
                    }
                },
                {
                    type: 'scatter',
                    symbolSize: symbolSize,
                    xAxisIndex: 3,
                    yAxisIndex: 3,
                    encode: {
                        x: 'Life Expectancy',
                        y: 'Population',
                        tooltip: [0, 1, 2, 3, 4]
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
