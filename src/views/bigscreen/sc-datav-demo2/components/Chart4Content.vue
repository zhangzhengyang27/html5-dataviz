<!-- Chart4 - 电网设备数量 (4个设备统计卡片) -->
<template>
  <div class="chart4-wrapper">
    <div v-for="(el, i) in items" :key="i" class="chart4-stat">
      <div class="chart4-icon"><span v-html="sanitizeSvg(el.iconSvg)" /></div>
      <div>
        <div class="chart4-row">
          <span>{{ el.label }}</span>
          <span class="chart4-num1">{{ formatNumber(el.value) }}</span>
          <span>{{ el.unit }}</span>
        </div>
        <div class="chart4-row">
          <span>{{ el.label2 }}</span>
          <span class="chart4-num2">{{ formatNumber(el.value2) }}</span>
          <span>{{ el.unit2 }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// @ts-nocheck
import { ref, onMounted, inject, watch } from 'vue'
import type { Ref } from 'vue'
import type { CityData } from '../ScDatavDemo2Page.vue'
import DOMPurify from 'dompurify'

const selectedCity = inject<Ref<string>>('selectedCity', ref('四川省'))
const cityData = inject<Ref<Record<string, CityData>>>('cityData', ref({}))

const getCurrentData = () => {
  return cityData.value[selectedCity.value] || cityData.value['四川省'] || null
}

const defaultItems = [
  {
    label: '线路',
    value: 120,
    unit: '回',
    label2: '长度',
    value2: 1220,
    unit2: 'KM',
    iconSvg:
      '<svg viewBox="0 0 1024 1024" width="1em" height="1em" fill="currentColor"><path d="M715.3 180.7h128c15 0 30.1-12.5 30.1-30.1 0-15-12.5-30.1-30.1-30.1h-128c-15 0-30.1 12.5-30.1 30.1s12.5 30.1 30.1 30.1zm389 0c-82.8 0-150.6 67.8-150.6 153.1 0 82.8 67.8 153.1 150.6 153.1s150.6-67.8 150.6-153.1c0-85.3-67.8-153.1-150.6-153.1zm0 246c-50.2 0-92.9-42.7-92.9-92.9s40.2-92.9 92.9-92.9c50.2 0 92.9 42.7 92.9 92.9s-40.2 92.9-92.9 92.9zM727.8 486.9H539.6c-7.5 0-160.6-22.6-160.6-163.1 0-135.5 140.5-140.5 155.6-140.5h47.7c15 0 27.6-15 27.6-30.1s-12.5-27.6-27.6-30.1h-47.7c-72.8 0-213.3 42.7-213.3 200.8 0 155.6 138 213.3 213.3 223.4h188.2c7.5 0 160.6 22.6 160.6 163.1 0 135.5-140.5 140.5-155.6 140.5H298.7c-10-75.3-72.8-130.5-148.1-130.5-82.8 0-150.6 67.8-150.6 153.1 0 82.8 67.8 150.6 150.6 150.6 70.3 0 130.5-50.2 145.6-115.5h278c75.3 0 213.3-42.7 213.3-200.8 0-155.6-138-213.3-213.3-220.9zM150.6 966.3c-50.2 0-92.9-42.7-92.9-92.9s40.2-92.9 92.9-92.9 92.9 42.7 92.9 92.9c-2.6 47.7-40.2 92.9-92.9 92.9z"/></svg>',
  },
  {
    label: '变电站',
    value: 48,
    unit: '座',
    label2: '功率',
    value2: 1820,
    unit2: 'MVA',
    iconSvg:
      '<svg viewBox="0 0 1024 1024" width="1em" height="1em" fill="currentColor"><path d="M650.8 556.4L510.6 504.8l63.8-205.6-225.8 231.2 119.1 65-64.4 184zm123.2 419H240.6c-33.3 0-62.2-13.4-85.8-39.8s-35.5-58.7-35.5-96v-352.3c0-16.8 12.1-30.4 27.1-30.4 15 0 27.1 13.6 27.1 30.4v352.3c0 20.9 6.4 38.3 19.6 53.1 13.3 14.8 28.8 22 47.5 22h533.4c18.7 0 34.2-7.2 47.4-22 13.3-14.8 19.7-32.2 19.7-53.1v-352.3c0-16.8 12.1-30.4 27.1-30.4 15 0 27.1 13.6 27.1 30.4v352.3c0 37.4-12 69.6-35.6 96-23.6 26.4-52.4 39.9-85.7 39.9zM992.9 439.7a25 25 0 01-15.5-5.4L505.1 67.5 43 427.8c-12.3 9.6-29.2 6.1-37.7-7.6s-5.5-32.8 6.8-42.3L489.6 5.6A24.8 24.8 0 01520.6 0l487.8 378.8c12.3 9.6 15.4 28.5 6.9 42.3a26.4 26.4 0 01-22.4 13z"/></svg>',
  },
  {
    label: '电缆',
    value: 140,
    unit: '回',
    label2: '长度',
    value2: 1520,
    unit2: 'KM',
    iconSvg:
      '<svg viewBox="0 0 1024 1024" width="1em" height="1em" fill="currentColor"><path d="M904 456h-56c-30.9 0-56 25.1-56 56 0 154.4-125.6 280-280 280S232 666.4 232 512s125.6-280 280-280c22.9 0 42.5-13.9 51.2-33.6h220.4c4.6 0 8.4-3.8 8.4-8.4 0-4.6-3.8-8.4-8.4-8.4H566.9c.2-1.9 1.1-3.6 1.1-5.6v-19.6h215.6c4.6 0 8.4-3.8 8.4-8.4 0-4.6-3.8-8.4-8.4-8.4H568V120c0-2-.9-3.7-1.1-5.6h216.7c4.6 0 8.4-3.8 8.4-8.4 0-4.6-3.8-8.4-8.4-8.4H563.2C554.5 77.9 534.9 64 512 64c-247.4 0-448 200.6-448 448s200.6 448 448 448 448-200.6 448-448c0-30.9-25.1-56-56-56zM512 904c-216.1 0-392-175.9-392-392s175.9-392 392-392v56c-185.6 0-336 150.4-336 336s150.4 336 336 336 336-150.4 336-336h56c0 216.1-175.9 392-392 392z"/></svg>',
  },
  {
    label: '换流站',
    value: 52,
    unit: '座',
    label2: '功率',
    value2: 1120,
    unit2: 'MVA',
    iconSvg:
      '<svg viewBox="0 0 1024 1024" width="1em" height="1em" fill="currentColor"><path d="M512 64c247.4 0 448 200.6 448 448s-200.6 448-448 448S64 759.4 64 512 264.6 64 512 64zm0 64c-212.1 0-384 171.9-384 384s171.9 384 384 384 384-171.9 384-384S724.1 128 512 128z"/><path d="M247 829.5A32 32 0 01199.7 786.6l2.1-2.3L770.3 215.8a32 32 0 0147.3 43l-2.1 2.3L247 829.5zM436.9 362.7a32 32 0 013.1 63.9l-3.1.1H256a32 32 0 01-3.1-63.9L256 362.7h180.9zm72.2 288.5c55.7-64.9 118-76.6 171.2-26.7l3.6 3.5c24.7 24.7 46.3 21.1 81.1-19.5a32 32 0 0148.6 41.7c-55.7 64.9-118 76.6-171.2 26.7l-3.6-3.5c-24.7-24.7-46.3-21.1-81.1 19.5a32 32 0 01-48.6-41.7z"/></svg>',
  },
]

const items = ref(defaultItems)

const updateItems = () => {
  const data = getCurrentData()
  if (!data) return
  const d = data.电网设备数量
  items.value = [
    { ...defaultItems[0], value: d.线路, value2: d.长度 },
    { ...defaultItems[1], value: d.变电站, value2: d.功率 },
    { ...defaultItems[2], value: d.电缆, value2: d.电缆长度 },
    { ...defaultItems[3], value: d.换流站, value2: d.换流功率 },
  ]
}

watch(selectedCity, updateItems)

onMounted(() => updateItems())

const animatedValues = ref<Record<number, number>>({})
const animatedValues2 = ref<Record<number, number>>({})

const _animateNumber = (target: number) => {
  return target.toLocaleString('en-US', { maximumFractionDigits: 0 })
}

onMounted(() => {
  items.value.forEach((item, i) => {
    animatedValues.value[i] = item.value
    animatedValues2.value[i] = item.value2
  })
})

const formatNumber = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 })

function sanitizeSvg(svg: string): string {
  return DOMPurify.sanitize(svg, { USE_PROFILES: { svg: true, svgFilters: true } })
}
</script>

<style scoped>
.chart4-wrapper {
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.chart4-stat {
  display: flex;
  align-items: center;
  color: rgba(255, 255, 255, 0.8);
}
.chart4-icon {
  margin-right: 6px;
  border-radius: 999px;
  border: 1px solid #3061db;
  padding: 0.4em;
  font-size: 1.6em;
  box-shadow: 0 0 10px #3061db;
  flex-shrink: 0;
}
.chart4-icon svg {
  display: block;
}
.chart4-row {
  display: flex;
  gap: 4px;
  align-items: baseline;
  white-space: nowrap;
}
.chart4-num1 {
  font-size: 20px;
  font-weight: 600;
  color: #3061db;
  text-shadow: 0 0 10px currentColor;
}
.chart4-num2 {
  font-size: 16px;
  font-weight: 600;
  color: #bdcfff;
}
</style>
