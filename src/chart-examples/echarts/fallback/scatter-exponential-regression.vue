<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" :scripts='["/echarts-data/lib/ecStat.min.js"]' />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

// 由 JSON 兜底条目转换（option）：官方脚本原样执行，$ 垫片桥接 $.get 取数语义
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
    // See https://github.com/ecomfe/echarts-stat
    echarts.registerTransform(ecStat.transform.regression);
    option = {
        dataset: [
            {
                source: [
                    [1, 4862.4],
                    [2, 5294.7],
                    [3, 5934.5],
                    [4, 7171.0],
                    [5, 8964.4],
                    [6, 10202.2],
                    [7, 11962.5],
                    [8, 14928.3],
                    [9, 16909.2],
                    [10, 18547.9],
                    [11, 21617.8],
                    [12, 26638.1],
                    [13, 34634.4],
                    [14, 46759.4],
                    [15, 58478.1],
                    [16, 67884.6],
                    [17, 74462.6],
                    [18, 79395.7]
                ]
            },
            {
                transform: {
                    type: 'ecStat:regression',
                    config: {
                        method: 'exponential'
                        // 'end' by default
                        // formulaOn: 'start'
                    }
                }
            }
        ],
        title: {
            text: '1981 - 1998 gross domestic product GDP (trillion yuan)',
            subtext: 'By ecStat.regression',
            sublink: 'https://github.com/ecomfe/echarts-stat',
            left: 'center'
        },
        tooltip: {
            trigger: 'axis',
            axisPointer: {
                type: 'cross'
            }
        },
        xAxis: {
            splitLine: {
                lineStyle: {
                    type: 'dashed'
                }
            }
        },
        yAxis: {
            splitLine: {
                lineStyle: {
                    type: 'dashed'
                }
            }
        },
        series: [
            {
                name: 'scatter',
                type: 'scatter',
                datasetIndex: 0
            },
            {
                name: 'line',
                type: 'line',
                smooth: true,
                datasetIndex: 1,
                symbolSize: 0.1,
                symbol: 'circle',
                label: { show: true, fontSize: 16 },
                labelLayout: { dx: -20 },
                encode: { label: 2, tooltip: 1 }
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
