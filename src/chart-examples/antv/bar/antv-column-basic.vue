<script setup>
const width = 600
const height = 400
const size = 36
import { ref, onMounted } from 'vue'
import { Column } from '@antv/g2plot'

const containerRef = ref(null)

onMounted(() => {
  const data = [
    { type: '家具', sales: 38 },
    { type: '食品', sales: 52 },
    { type: '服饰', sales: 61 },
    { type: '数码', sales: 145 },
    { type: '母婴', sales: 48 },
  ]

  const column = new Column(containerRef.value, {
    data,
    xField: 'type',
    yField: 'sales',
    color: '#6366f1',
    label: {
      position: 'top',
    },
    xAxis: {
      label: {
        autoHide: true,
        autoRotate: false,
      },
    },
  })

  column.render()
})
</script>

<template>
  <div ref="containerRef" class="chart-wrap"></div>
</template>

<style scoped>
.chart-wrap {
  width: 100%;
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
}
</style>
