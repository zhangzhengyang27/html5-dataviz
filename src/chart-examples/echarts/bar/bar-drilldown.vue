<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const option = {
    xAxis: {
      data: ['Animals', 'Fruits', 'Cars'],
    },
    yAxis: {},
    dataGroupId: '',
    animationDurationUpdate: 500,
    series: {
      type: 'bar',
      id: 'sales',
      data: [
        {
          value: 5,
          groupId: 'animals',
        },
        {
          value: 2,
          groupId: 'fruits',
        },
        {
          value: 4,
          groupId: 'cars',
        },
      ],
      universalTransition: {
        enabled: true,
        divideShape: 'clone',
      },
    },
  }
  ctx.setOption(option)
  const drilldownData = [
    {
      dataGroupId: 'animals',
      data: [
        ['Cats', 4],
        ['Dogs', 2],
        ['Cows', 1],
        ['Sheep', 2],
        ['Pigs', 1],
      ],
    },
    {
      dataGroupId: 'fruits',
      data: [
        ['Apples', 4],
        ['Oranges', 2],
      ],
    },
    {
      dataGroupId: 'cars',
      data: [
        ['Toyota', 4],
        ['Opel', 2],
        ['Volkswagen', 2],
      ],
    },
  ]
  ctx.myChart.on('click', function (event) {
    if (event.data) {
      var subData = drilldownData.find(function (data) {
        return data.dataGroupId === event.data.groupId
      })
      if (!subData) {
        return
      }
      ctx.setOption({
        xAxis: {
          data: subData.data.map(function (item) {
            return item[0]
          }),
        },
        series: {
          type: 'bar',
          id: 'sales',
          dataGroupId: subData.dataGroupId,
          data: subData.data.map(function (item) {
            return item[1]
          }),
          universalTransition: {
            enabled: true,
            divideShape: 'clone',
          },
        },
        graphic: [
          {
            type: 'text',
            left: 50,
            top: 20,
            style: {
              text: 'Back',
              fontSize: 18,
            },
            onclick: function () {
              ctx.setOption(option)
            },
          },
        ],
      })
    }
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
