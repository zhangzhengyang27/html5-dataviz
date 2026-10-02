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
  fetch('/echarts-data/data/asset/geo/flight-seats.svg')
    .then((r) => r.text())
    .then(function (svg) {
      ctx.echarts.registerMap('flight-seats', { svg: svg })
      const takenSeatNames = ['26E', '26D', '26C', '25D', '23C', '21A', '20F']
      option = {
        tooltip: {},
        geo: {
          map: 'flight-seats',
          roam: true,
          selectedMode: 'multiple',
          layoutCenter: ['50%', '50%'],
          layoutSize: '95%',
          tooltip: {
            show: true,
          },
          itemStyle: {
            color: '#fff',
          },
          emphasis: {
            itemStyle: {
              color: undefined,
              borderColor: 'green',
              borderWidth: 2,
            },
            label: {
              show: false,
            },
          },
          select: {
            itemStyle: {
              color: 'green',
            },
            label: {
              show: false,
              textBorderColor: '#fff',
              textBorderWidth: 2,
            },
          },
          regions: makeTakenRegions(takenSeatNames),
        },
      }
      function makeTakenRegions(takenSeatNames) {
        var regions = []
        for (var i = 0; i < takenSeatNames.length; i++) {
          regions.push({
            name: takenSeatNames[i],
            silent: true,
            itemStyle: {
              color: '#bf0e08',
            },
            emphasis: {
              itemStyle: {
                borderColor: '#aaa',
                borderWidth: 1,
              },
            },
            select: {
              itemStyle: {
                color: '#bf0e08',
              },
            },
          })
        }
        return regions
      }
      ctx.setOption(option)
      // Get selected seats.
      ctx.myChart.on('geoselectchanged', function (params) {
        const selectedNames = params.allSelected[0].name.slice()
        // Remove taken seats.
        for (var i = selectedNames.length - 1; i >= 0; i--) {
          if (takenSeatNames.indexOf(selectedNames[i]) >= 0) {
            selectedNames.splice(i, 1)
          }
        }
        console.log('selected', selectedNames)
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
