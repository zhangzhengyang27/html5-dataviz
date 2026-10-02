<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const uploadedDataURL = '/echarts-data/data/asset/data/ec-option-doc-statistics-201604.json'
  ctx.myChart.showLoading()
  fetch(uploadedDataURL)
    .then((r) => r.json())
    .then(function (rawData) {
      ctx.myChart.hideLoading()
      function convert(source, target, basePath) {
        for (let key in source) {
          let path = basePath ? basePath + '.' + key : key
          if (!key.match(/^\$/)) {
            target.children = target.children || []
            const child = {
              name: path,
            }
            target.children.push(child)
            convert(source[key], child, path)
          }
        }
        if (!target.children) {
          target.value = source.$count || 1
        } else {
          target.children.push({
            name: basePath,
            value: source.$count,
          })
        }
      }
      const data = {
        children: [],
      }
      convert(rawData, data, '')
      const option = {
        title: {
          text: 'ECharts Options',
          subtext: '2016/04',
          left: 'leafDepth',
        },
        tooltip: {},
        series: [
          {
            name: 'option',
            type: 'treemap',
            visibleMin: 300,
            data: data.children,
            leafDepth: 2,
            levels: [
              {
                itemStyle: {
                  borderColor: '#555',
                  borderWidth: 4,
                  gapWidth: 4,
                },
              },
              {
                colorSaturation: [0.3, 0.6],
                itemStyle: {
                  borderColorSaturation: 0.7,
                  gapWidth: 2,
                  borderWidth: 2,
                },
              },
              {
                colorSaturation: [0.3, 0.5],
                itemStyle: {
                  borderColorSaturation: 0.6,
                  gapWidth: 1,
                },
              },
              {
                colorSaturation: [0.3, 0.5],
              },
            ],
          },
        ],
      }
      ctx.setOption(option)
    })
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
