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
  ctx
    .fetchJson('/data/asset/data/obama_budget_proposal_2012.list.json')
    .then(function (obama_budget_2012) {
      ctx.myChart.hideLoading()
      option = {
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow',
            label: {
              show: true,
            },
          },
        },
        toolbox: {
          show: true,
          feature: {
            mark: { show: true },
            dataView: { show: true, readOnly: false },
            magicType: { show: true, type: ['line', 'bar'] },
            restore: { show: true },
            saveAsImage: { show: true },
          },
        },
        calculable: true,
        legend: {
          data: ['Growth', 'Budget 2011', 'Budget 2012'],
          itemGap: 5,
        },
        grid: {
          top: '12%',
          left: '1%',
          right: '10%',
          containLabel: true,
        },
        xAxis: [
          {
            type: 'category',
            data: obama_budget_2012.names,
          },
        ],
        yAxis: [
          {
            type: 'value',
            name: 'Budget (million USD)',
            axisLabel: {
              formatter: function (a) {
                a = +a
                return isFinite(a) ? ctx.echarts.format.addCommas(+a / 1000) : ''
              },
            },
          },
        ],
        dataZoom: [
          {
            show: true,
            start: 94,
            end: 100,
          },
          {
            type: 'inside',
            start: 94,
            end: 100,
          },
          {
            show: true,
            yAxisIndex: 0,
            filterMode: 'empty',
            width: 30,
            height: '80%',
            showDataShadow: false,
            left: '93%',
          },
        ],
        series: [
          {
            name: 'Budget 2011',
            type: 'bar',
            data: obama_budget_2012.budget2011List,
          },
          {
            name: 'Budget 2012',
            type: 'bar',
            data: obama_budget_2012.budget2012List,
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
