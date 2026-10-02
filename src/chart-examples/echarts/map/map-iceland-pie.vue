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
  ctx.myChart.showLoading()
  ctx.fetchJson('/data/asset/geo/iceland.geo.json').then(function (geoJSON) {
    ctx.echarts.registerMap('iceland', geoJSON)
    function randomPieSeries(center, radius) {
      const data = ['A', 'B', 'C', 'D'].map((t) => {
        return {
          value: Math.round(Math.random() * 100),
          name: 'Category ' + t,
        }
      })
      return {
        type: 'pie',
        coordinateSystem: 'geo',
        tooltip: {
          formatter: '{b}: {c} ({d}%)',
        },
        label: {
          show: false,
        },
        labelLine: {
          show: false,
        },
        animationDuration: 0,
        radius,
        center,
        data,
      }
    }
    option = {
      geo: {
        map: 'iceland',
        roam: true,
        aspectScale: Math.cos((65 * Math.PI) / 180),
        // nameProperty: 'name_en', // If using en name.
        itemStyle: {
          areaColor: '#e7e8ea',
        },
        emphasis: {
          label: { show: false },
        },
      },
      tooltip: {},
      legend: {},
      series: [
        randomPieSeries([-19.007740346534653, 64.1780281585128], 45),
        randomPieSeries([-17.204666089108912, 65.44804833928391], 25),
        randomPieSeries([-15.264995297029705, 64.8592208009264], 30),
        randomPieSeries(
          // it's also supported to use geo region name as center since v5.4.1
          +ctx.echarts.version.split('.').slice(0, 3).join('') > 540
            ? 'Vestfirðir'
            : // or you can only use the LngLat array
              [-13, 66],
          30
        ),
      ],
    }
    ctx.myChart.hideLoading()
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
