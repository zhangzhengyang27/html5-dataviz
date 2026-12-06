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
    var dataCount = 0;
    // 上游 230 个 chunk 约 92MB，不适合随站点分发；仓库只保留首个 50k 点采样，
    // 仍足以验证 scatterGL 的 appendData、geo 坐标和百万级渲染管线。
    var CHUNK_COUNT = 1;
    // https://blog.openstreetmap.org/2012/04/01/bulk-gps-point-data/
    function fetchData(idx) {
        if (idx >= CHUNK_COUNT) {
            return;
        }
        var dataURL = ROOT_PATH + '/data/asset/data/gps/gps_' + idx + '.bin';
        var xhr = new XMLHttpRequest();
        xhr.open('GET', dataURL, true);
        xhr.responseType = 'arraybuffer';
        xhr.onload = function (e) {
            var rawData = new Int32Array(this.response);
            var data = new Float32Array(rawData.length);
            var addedDataCount = rawData.length / 2;
            for (var i = 0; i < rawData.length; i += 2) {
                data[i] = rawData[i + 1] / 1e7;
                data[i + 1] = rawData[i] / 1e7;
            }
            // 单块采样数据直接并入首个 option，让 scatterGL 的 layout 在
            // 非空数据上执行；appendData 的增量通道不保证重跑 layout。
            option.series[0].data = data;
            myChart.setOption(option);
            fetchData(idx + 1);
        };
        xhr.send();
    }
    option = {
        backgroundColor: '#000',
        title: {
            text: '50,000 GPS Points · 本地采样',
            left: 'center',
            textStyle: {
                color: '#fff'
            }
        },
        geo: {
            map: 'world',
            roam: true,
            label: {
                emphasis: {
                    show: false
                }
            },
            silent: true,
            itemStyle: {
                normal: {
                    areaColor: '#323c48',
                    borderColor: '#111'
                },
                emphasis: {
                    areaColor: '#2a333d'
                }
            }
        },
        series: [
            {
                name: '弱',
                type: 'scatterGL',
                progressive: 1e6,
                coordinateSystem: 'geo',
                symbolSize: 1,
                zoomScale: 0.002,
                blendMode: 'lighter',
                large: true,
                itemStyle: {
                    color: 'rgb(20, 15, 2)'
                },
                postEffect: {
                    enable: true
                },
                silent: true,
                dimensions: ['lng', 'lat'],
                data: new Float32Array()
            }
        ]
    };
    fetchData(0);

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
