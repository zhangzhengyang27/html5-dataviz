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
  fetch('/echarts-data/data/asset/geo/Sicily_prehellenic_topographic_map.svg')
    .then((r) => r.text())
    .then(function (svg) {
      ctx.echarts.registerMap('sicily', { svg: svg })
      option = {
        tooltip: {
          formatter: function (params) {
            console.log(params)
            return [
              params.name + ':',
              'xxxxxxxxxxxxxxxx',
              'xxxxxxxxxxxxxxxx',
              'xxxxxxxxxxxxxxxx',
            ].join('<br>')
          },
        },
        geo: [
          {
            map: 'sicily',
            roam: true,
            layoutCenter: ['50%', '50%'],
            layoutSize: '100%',
            selectedMode: 'single',
            tooltip: {
              show: true,
              confine: true,
              formatter: function (params) {
                return [
                  'This is the introduction:',
                  'xxxxxxxxxxxxxxxxxxxxx',
                  'xxxxxxxxxxxxxxxxxxxxx',
                  'xxxxxxxxxxxxxxxxxxxxx',
                  'xxxxxxxxxxxxxxxxxxxxx',
                  'xxxxxxxxxxxxxxxxxxxxx',
                  'xxxxxxxxxxxxxxxxxxxxx',
                  'xxxxxxxxxxxxxxxxxxxxx',
                  'xxxxxxxxxxxxxxxxxxxxx',
                  'xxxxxxxxxxxxxxxxxxxxx',
                  'xxxxxxxxxxxxxxxxxxxxx',
                ].join('<br>')
              },
            },
            itemStyle: {
              color: undefined,
            },
            emphasis: {
              label: {
                show: false,
              },
            },
            select: {
              itemStyle: {
                color: '#b50205',
              },
              label: {
                show: false,
              },
            },
            regions: [
              {
                name: 'route1',
                itemStyle: {
                  borderWidth: 0,
                },
                select: {
                  itemStyle: {
                    color: '#b5280d',
                    borderWidth: 0,
                  },
                },
                tooltip: {
                  position: 'right',
                  alwaysShowContent: true,
                  enterable: true,
                  extraCssText: 'user-select: text',
                  formatter: [
                    'Route 1:',
                    'xxxxxxxxxxxxxxxxxxxxxxxxxxx',
                    'xxxxxxxxxxxxxxxxxxxxxxxxxxx',
                    'xxxxxxxxxxxxxxxxxxxxxxxxxxx',
                    'xxxxxxxxxxxxxxxxxxxxxxxxxxx',
                    'xxxxxxxxxxxxxxxxxxxxxxxxxxx',
                  ].join('<br>'),
                },
              },
              {
                name: 'route2',
                itemStyle: {
                  borderWidth: 0,
                },
                select: {
                  itemStyle: {
                    color: '#b5280d',
                    borderWidth: 0,
                  },
                },
                tooltip: {
                  position: 'left',
                  alwaysShowContent: true,
                  enterable: true,
                  extraCssText: 'user-select: text',
                  formatter: [
                    'Route 2:',
                    'xxxxxxxxxxxxxx',
                    'xxxxxxxxxxxxxx',
                    'xxxxxxxxxxxxxx',
                    'xxxxxxxxxxxxxx',
                    'xxxxxxxxxxxxxx',
                    'xxxxxxxxxxxxxx',
                    'xxxxxxxxxxxxxx',
                    'xxxxxxxxxxxxxx',
                  ].join('<br>'),
                },
              },
            ],
          },
        ],
        // -------------
        // Make buttons
        grid: {
          top: 10,
          left: 'center',
          width: 80,
          height: 20,
        },
        xAxis: {
          axisLine: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          axisTick: { show: false },
        },
        yAxis: {
          axisLine: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          axisTick: { show: false },
        },
        series: {
          type: 'scatter',
          itemStyle: {},
          label: {
            show: true,
            borderColor: '#999',
            borderWidth: 1,
            borderRadius: 2,
            backgroundColor: '#fff',
            padding: [3, 5],
            fontSize: 18,
            opacity: 1,
            color: '#333',
          },
          encode: {
            label: 2,
          },
          symbolSize: 0,
          tooltip: { show: false },
          selectedMode: 'single',
          select: {
            label: {
              color: '#fff',
              borderColor: '#555',
              backgroundColor: '#555',
            },
          },
          data: [
            [0, 0, 'route1'],
            [1, 0, 'route2'],
          ],
        },
        // Make buttons end
        // -----------------
      }
      ctx.setOption(option)
      ctx.myChart.on('selectchanged', function (params) {
        if (!params.selected.length) {
          ctx.myChart.dispatchAction({
            type: 'hideTip',
          })
          ctx.myChart.dispatchAction({
            type: 'geoSelect',
            geoIndex: 0,
            // Use no name to unselect.
          })
        } else {
          var btnDataIdx = params.selected[0].dataIndex[0]
          var name = option.series.data[btnDataIdx][2]
          ctx.myChart.dispatchAction({
            type: 'geoSelect',
            geoIndex: 0,
            name: name,
          })
          ctx.myChart.dispatchAction({
            type: 'showTip',
            geoIndex: 0,
            name: name,
          })
        }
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
