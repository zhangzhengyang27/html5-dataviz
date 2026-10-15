<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" :scripts="["/echarts-data/lib/ecSimpleTransform.js"]" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

// 由 JSON 兜底条目转换（api-async）：官方脚本原样执行，$ 垫片桥接 $.get 取数语义
const onReady = async ({ myChart, echarts, fetchJson, registerMap, registerTransform, loadScript }) => {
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
    Promise.resolve(fetch('/echarts-data/data/asset/data/life-expectancy-table.json').then(r => r.json())).then(function(res) {
    run(res);
    });
    function run(_rawData) {
        echarts.registerTransform(ecSimpleTransform.aggregate);
        option = {
            dataset: [
                {
                    id: 'raw',
                    source: _rawData
                },
                {
                    id: 'since_year',
                    fromDatasetId: 'raw',
                    transform: [
                        {
                            type: 'filter',
                            config: {
                                dimension: 'Year',
                                gte: 1950
                            }
                        }
                    ]
                },
                {
                    id: 'income_aggregate',
                    fromDatasetId: 'since_year',
                    transform: [
                        {
                            type: 'ecSimpleTransform:aggregate',
                            config: {
                                resultDimensions: [
                                    { name: 'min', from: 'Income', method: 'min' },
                                    { name: 'Q1', from: 'Income', method: 'Q1' },
                                    { name: 'median', from: 'Income', method: 'median' },
                                    { name: 'Q3', from: 'Income', method: 'Q3' },
                                    { name: 'max', from: 'Income', method: 'max' },
                                    { name: 'Country', from: 'Country' }
                                ],
                                groupBy: 'Country'
                            }
                        },
                        {
                            type: 'sort',
                            config: {
                                dimension: 'Q3',
                                order: 'asc'
                            }
                        }
                    ]
                }
            ],
            title: {
                text: 'Income since 1950'
            },
            tooltip: {
                trigger: 'axis',
                confine: true
            },
            xAxis: {
                name: 'Income',
                nameLocation: 'middle',
                nameGap: 30,
                scale: true
            },
            yAxis: {
                type: 'category'
            },
            grid: {
                bottom: 140
            },
            legend: {
                selected: { detail: false }
            },
            dataZoom: [
                {
                    type: 'inside'
                },
                {
                    type: 'slider',
                    height: 20,
                    bottom: 60
                }
            ],
            series: [
                {
                    name: 'boxplot',
                    type: 'boxplot',
                    datasetId: 'income_aggregate',
                    itemStyle: {
                        color: '#b8c5f2'
                    },
                    encode: {
                        x: ['min', 'Q1', 'median', 'Q3', 'max'],
                        y: 'Country',
                        itemName: ['Country'],
                        tooltip: ['min', 'Q1', 'median', 'Q3', 'max']
                    }
                },
                {
                    name: 'detail',
                    type: 'scatter',
                    datasetId: 'since_year',
                    symbolSize: 6,
                    tooltip: {
                        trigger: 'item'
                    },
                    label: {
                        show: true,
                        position: 'top',
                        align: 'left',
                        verticalAlign: 'middle',
                        rotate: 90,
                        fontSize: 12
                    },
                    itemStyle: {
                        color: '#d00000'
                    },
                    encode: {
                        x: 'Income',
                        y: 'Country',
                        label: 'Year',
                        itemName: 'Year',
                        tooltip: ['Country', 'Year', 'Income']
                    }
                }
            ]
        };
        myChart.setOption(option);
    }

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
