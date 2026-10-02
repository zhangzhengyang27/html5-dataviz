<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  let option
  fetch('/echarts-data/data/asset/geo/Veins_Medical_Diagram_clip_art.svg')
    .then((r) => r.text())
    .then(function (svg) {
      ctx.echarts.registerMap('organ_diagram', { svg: svg })
      option = {
        tooltip: {},
        geo: {
          left: 10,
          right: '50%',
          map: 'organ_diagram',
          selectedMode: 'multiple',
          emphasis: {
            focus: 'self',
            itemStyle: {
              color: null,
            },
            label: {
              position: 'bottom',
              distance: 0,
              textBorderColor: '#fff',
              textBorderWidth: 2,
            },
          },
          blur: {},
          select: {
            itemStyle: {
              color: '#b50205',
            },
            label: {
              show: false,
              textBorderColor: '#fff',
              textBorderWidth: 2,
            },
          },
        },
        grid: {
          left: '60%',
          top: '20%',
          bottom: '20%',
        },
        xAxis: {},
        yAxis: {
          data: [
            'heart',
            'large-intestine',
            'small-intestine',
            'spleen',
            'kidney',
            'lung',
            'liver',
          ],
        },
        series: [
          {
            type: 'bar',
            emphasis: {
              focus: 'self',
            },
            data: [121, 321, 141, 52, 198, 289, 139],
          },
        ],
      }
      ctx.setOption(option)
      ctx.myChart.on('mouseover', { seriesIndex: 0 }, function (event) {
        ctx.myChart.dispatchAction({
          type: 'highlight',
          geoIndex: 0,
          name: event.name,
        })
      })
      ctx.myChart.on('mouseout', { seriesIndex: 0 }, function (event) {
        ctx.myChart.dispatchAction({
          type: 'downplay',
          geoIndex: 0,
          name: event.name,
        })
      })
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
