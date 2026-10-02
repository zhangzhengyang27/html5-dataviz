<script setup>
const width = 600
const height = 400
const size = 36
const data = [
  { x: '一月', y: 38, type: '一类' },
  { x: '二月', y: 52, type: '一类' },
  { x: '三月', y: 61, type: '一类' },
  { x: '四月', y: 45, type: '一类' },
  { x: '五月', y: 48, type: '一类' },
  { x: '六月', y: 38, type: '一类' },
  { x: '一月', y: 20, type: '二类' },
  { x: '二月', y: 32, type: '二类' },
  { x: '三月', y: 41, type: '二类' },
  { x: '四月', y: 25, type: '二类' },
  { x: '五月', y: 28, type: '二类' },
  { x: '六月', y: 18, type: '二类' },
]
import { ref, onMounted } from 'vue'
import { Facet } from '@antv/g2plot'

const chartRef = ref(null)

onMounted(() => {
  Promise.all([
    fetch('https://gw.alipayobjects.com/os/antvdemo/assets/data/diamond.json').then((res) =>
      res.json()
    ),
    fetch('https://gw.alipayobjects.com/os/antfincdn/ICk9dCBRyL/facet-data.json').then((res) =>
      res.json()
    ),
  ]).then(([sourceData, datas]) => {
    const chart = new Facet(chartRef.value, {
      appendPadding: [0, 18, -50, 32],
      data: sourceData,
      type: 'tree',
      fields: ['clarity'],
      meta: {
        cut: {
          sync: true,
          // 手动进行排序，保证颜色映射正确
          values: ['Ideal', 'Good', 'Premium', 'Very-Good', 'Fair'],
        },
        mean: {
          sync: true,
          tickCount: 5,
          formatter: (v) => `${Math.ceil(v)}`,
        },
      },
      // tree-facet 连接线样式和是否平滑
      line: {
        style: {
          stroke: '#dedede',
        },
        smooth: true,
      },
      axes: {},
      tooltip: { showMarkers: false },
      eachView: (view, facet) => {
        const { rowIndex } = facet || {}
        const facetData = datas[rowIndex]
        if (rowIndex === 0) {
          return {
            type: 'pie',
            options: {
              data: facetData,
              meta: {
                mean: {
                  // 关闭饼图 'mean'字段的 scale 同步
                  sync: false,
                },
              },
              angleField: 'mean',
              colorField: 'cut',
              radius: 1,
              pieStyle: { stroke: null },
              // 添加动画
              animation: {},
              // 添加交互
              interactions: [{ type: 'element-active' }],
            },
          }
        }
        return {
          type: 'column',
          options: {
            data: facetData,
            meta: {
              mean: {
                // 关闭饼图 'mean'字段的 scale 同步
                sync: rowIndex === 0 ? false : true,
              },
            },
            xField: 'cut',
            yField: 'mean',
            seriesField: 'cut',
            columnStyle: { fillOpacity: 0.85 },
            // 添加动画
            animation: {},
            // 添加交互
            interactions: [{ type: 'element-active' }, { type: 'active-region' }],
          },
        }
      },
    })

    chart.render()
  })
})
</script>

<template>
  <div class="chart-wrap">
    <div ref="chartRef" class="chart-container"></div>
  </div>
</template>

<style scoped>
.chart-wrap {
  width: 100%;
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
}
.chart-container {
  width: 100%;
  height: 100%;
}
</style>
