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
    var CHUNK_COUNT = 32;
    var dataCount = 0;
    function fetchData(idx) {
        if (idx >= CHUNK_COUNT) {
            return;
        }
        var dataURL = ROOT_PATH + '/data/asset/data/links-ny/links_ny_' + idx + '.bin';
        var xhr = new XMLHttpRequest();
        xhr.open('GET', dataURL, true);
        xhr.responseType = 'arraybuffer';
        xhr.onload = function (e) {
            var rawData = new Float32Array(this.response);
            var data = new Float64Array(rawData.length - 2);
            var offsetX = rawData[0];
            var offsetY = rawData[1];
            var off = 0;
            var addedDataCount = 0;
            for (var i = 2; i < rawData.length;) {
                var count = rawData[i++];
                data[off++] = count;
                for (var k = 0; k < count; k++) {
                    var x = rawData[i++] + offsetX;
                    var y = rawData[i++] + offsetY;
                    data[off++] = x;
                    data[off++] = y;
                    addedDataCount++;
                }
            }
            myChart.appendData({
                seriesIndex: 0,
                data: data
            });
            dataCount += addedDataCount;
            fetchData(idx + 1);
        };
        xhr.send();
    }
    option = {
        progressive: 20000,
        backgroundColor: '#111',
        geo: {
            center: [-74.04327099998152, 40.86737600240287],
            zoom: 360,
            map: 'world',
            roam: true,
            silent: true,
            itemStyle: {
                normal: {
                    color: 'transparent',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1
                }
            }
        },
        series: [
            {
                type: 'linesGL',
                coordinateSystem: 'geo',
                blendMode: 'lighter',
                dimensions: ['value'],
                data: new Float64Array(),
                polyline: true,
                large: true,
                lineStyle: {
                    color: 'orange',
                    opacity: 0.3
                }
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
