<script setup>
const width = 600
const height = 400
const size = 36
import { ref, onMounted } from 'vue'
import { Pie, G2 } from '@antv/g2plot'

const chartRef = ref(null)

onMounted(() => {
  const G = G2.getEngine('canvas')

  const data = [
    { sex: '男', sold: 0.45 },
    { sex: '女', sold: 0.55 },
  ]

  const chart = new Pie(chartRef.value, {
    appendPadding: 10,
    data,
    angleField: 'sold',
    colorField: 'sex',
    radius: 0.66,
    color: ['#1890ff', '#f04864'],
    label: {
      content: (obj) => {
        const group = new G.Group({})
        group.addShape({
          type: 'image',
          attrs: {
            x: 0,
            y: 0,
            width: 40,
            height: 50,
            img:
              obj.sex === '男'
                ? 'https://gw.alipayobjects.com/zos/rmsportal/oeCxrAewtedMBYOETCln.png'
                : 'https://gw.alipayobjects.com/zos/rmsportal/mweUsJpBWucJRixSfWVP.png',
          },
        })

        group.addShape({
          type: 'text',
          attrs: {
            x: 20,
            y: 54,
            text: obj.sex,
            textAlign: 'center',
            textBaseline: 'top',
            fill: obj.sex === '男' ? '#1890ff' : '#f04864',
          },
        })
        return group
      },
    },
    interactions: [{ type: 'element-active' }],
  })

  chart.render()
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
