<!-- Chart6 - 故障异常 (使用 DatavScrollTable) -->
<template>
  <div class="chart6-wrap">
    <DatavScrollTable :config="tableConfig" />
  </div>
</template>

<script setup lang="ts">
import { ref, inject, watch, computed } from 'vue'
import type { Ref } from 'vue'
import DatavScrollTable from '@/components/datav/DatavScrollTable.vue'
import type { CityData } from '../ScDatavDemo2Page.vue'
import type { ScrollTableConfig } from '@/types/datav'

const selectedCity = inject<Ref<string>>('selectedCity', ref('四川省'))
const cityData = inject<Ref<Record<string, CityData>>>('cityData', ref({}))

const getCurrentData = () => {
  return cityData.value[selectedCity.value] || cityData.value['四川省'] || null
}

const generateRows = (cityName: string): string[][] => {
  const current = getCurrentData()
  const baseRows = current?.故障异常 ?? []
  const prefix = cityName.replace(/市$|彝族自治州$|藏族自治州$/, '')
  if (baseRows.length > 0) {
    return baseRows.map((row, idx) => [
      String(idx + 1),
      `${prefix}${row.故障事件}`,
      String(row.异常次数),
      String(row.报警次数),
      row.是否解决,
    ])
  }
  return Array.from({ length: 20 }, (_, k) => [
    String(k + 1),
    `故障${k + 1}`,
    String(Math.round(Math.random() * 1000)),
    String(Math.round(Math.random() * 100)),
    k % 2 === 0 ? '处理中' : '已处理',
  ])
}

const tableData = ref<string[][]>(generateRows(selectedCity.value))

const tableConfig = computed<ScrollTableConfig>(() => ({
  header: ['序号', '故障事件', '异常次数', '报警次数', '是否解决'],
  data: tableData.value,
  rowNum: 6,
  waitTime: 2000,
  headerBGC: 'rgba(48, 97, 219, 0.25)',
  headerFontSize: 13,
  columnFontSize: 13,
  columnMarginTop: 8,
  oddRowBGC: 'transparent',
  evenRowBGC: 'rgba(48, 97, 219, 0.06)',
  align: ['center', 'left', 'right', 'right', 'right'],
  columnWidth: [52, 0, 72, 72, 72],
  index: false,
  carousel: 'single',
  autoPlay: true,
}))

watch(selectedCity, () => {
  tableData.value = generateRows(selectedCity.value)
})
</script>

<style scoped>
.chart6-wrap {
  width: 100%;
  height: 100%;
  padding: 4px 0;
}
</style>
