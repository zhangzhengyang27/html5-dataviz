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
    async function loadScript(src) {
      window.__loadedScripts = window.__loadedScripts || new Set();
      if (window.__loadedScripts.has(src)) return;
      window.__loadedScripts.add(src);
      return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = () => reject(new Error('Failed to load ' + src));
        document.head.appendChild(s);
      });
    }
    await loadScript('https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js');
    var config = {
        color: '#c0101a',
        levels: 1,
        intensity: 4,
        threshold: 0.01
    };
    var canvas = document.createElement('canvas');
    canvas.width = 4096;
    canvas.height = 2048;
    var context = canvas.getContext('2d');
    context.lineWidth = 0.5;
    context.strokeStyle = config.color;
    context.fillStyle = config.color;
    context.shadowColor = config.color;
    Promise.all([]).then(function() {
    image('/echarts-data/data-gl/asset/bathymetry_bw_composite_4k.jpg').then(function (image) {
            var m = image.height, n = image.width, values = new Array(n * m), contours = d3.contours().size([n, m]).smooth(true), projection = d3.geoIdentity().scale(canvas.width / n), path = d3.geoPath(projection, context);
            //   StackBlur.R(image, 5);
            for (var j = 0, k = 0; j < m; ++j) {
                for (var i = 0; i < n; ++i, ++k) {
                    values[k] = image.data[k << 2] / 255;
                }
            }
            var opt = {
                image: canvas
            };
            var results = [];
            function update(threshold, levels) {
                context.clearRect(0, 0, canvas.width, canvas.height);
                var thresholds = [];
                for (var i = 0; i < levels; i++) {
                    thresholds.push((threshold + (1 / levels) * i) % 1);
                }
                results = contours.thresholds(thresholds)(values);
                redraw();
            }
            function redraw() {
                results.forEach(function (d, idx) {
                    context.beginPath();
                    path(d);
                    context.globalAlpha = 1;
                    context.stroke();
                    if (idx > (config.levels / 5) * 3) {
                        context.globalAlpha = 0.01;
                        context.fill();
                    }
                });
                opt.onupdate();
            }
            d3.timer(function (t) {
                var threshold = (t % 10000) / 10000;
                update(threshold, 1);
            });
            initCharts(opt);
            update(config.threshold, config.levels);
        });
        function image(url) {
            return new Promise(function (resolve) {
                var image = new Image();
                image.src = url;
                image.crossOrigin = 'Anonymous';
                image.onload = function () {
                    var canvas = document.createElement('canvas');
                    canvas.width = image.width / 8;
                    canvas.height = image.height / 8;
                    var var context = canvas.getContext('2d');
                    context.drawImage(image, 0, 0, canvas.width, canvas.height);
                    resolve(context.getImageData(0, 0, canvas.width, canvas.height));
                };
            });
        }
        function initCharts(opt) {
            var contourChart = echarts.init(document.createElement('canvas'), null, {
                width: 4096,
                height: 2048
            });
            var img = new echarts.graphic.Image({
                style: {
                    image: opt.image,
                    x: -1,
                    y: -1,
                    width: opt.image.width + 2,
                    height: opt.image.height + 2
                }
            });
            contourChart.getZr().add(img);
            opt.onupdate = function () {
                img.dirty();
            };
            myChart.setOption({
                backgroundColor: '#000',
                globe: {
                    environment: '/echarts-data/data-gl/asset/starfield.jpg',
                    heightTexture: '/echarts-data/data-gl/asset/bathymetry_bw_composite_4k.jpg',
                    displacementScale: 0.05,
                    displacementQuality: 'high',
                    baseColor: '#000',
                    shading: 'realistic',
                    realisticMaterial: {
                        roughness: 0.2,
                        metalness: 0
                    },
                    postEffect: {
                        enable: true,
                        depthOfField: {
                        // enable: true
                        }
                    },
                    light: {
                        ambient: {
                            intensity: 0
                        },
                        main: {
                            intensity: 0.1,
                            shadow: false
                        },
                        ambientCubemap: {
                            texture: '/echarts-data/data-gl/asset/lake.hdr',
                            exposure: 1,
                            diffuseIntensity: 0.5,
                            specularIntensity: 2
                        }
                    },
                    viewControl: {
                        autoRotate: false
                    },
                    layers: [
                        {
                            type: 'blend',
                            blendTo: 'emission',
                            texture: contourChart,
                            intensity: config.intensity
                        }
                    ]
                }
            });
        }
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
