<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import BigScreenContainer from '../components/BigScreenContainer.vue'
import BigScreenHeader from '../components/BigScreenHeader.vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import DatavDecorations from '@/components/datav/DatavDecorations.vue'
import DatavCountTo from '@/components/datav/DatavCountTo.vue'
import TeaVarietyPanel from './components/TeaVarietyPanel.vue'
import type { TraceData } from './composables/useTeaTraceData'

defineOptions({ name: 'TeaTraceabilityPage' })

// ==================== 导航数据 ====================
const bottomNavItems = ref([
  { name: '数字溯源', active: true },
  { name: '病虫害测报' },
  { name: '非化学农药监管' },
  { name: '茶山地貌' },
  { name: '数字交易' },
  { name: '数字加工' },
  { name: '白茶文旅' },
  { name: '茶文化' },
])

const activeNavIndex = ref(0)

interface NavCategoryData {
  label: string
  provinces: string[]
  color: string
}

const navCategoryData: NavCategoryData[] = [
  { label: '数字溯源', provinces: ['福建', '浙江', '云南', '安徽'], color: '#4B7EFE' },
  { label: '病虫害测报', provinces: ['四川', '贵州', '湖南', '江西'], color: '#FF6B6B' },
  { label: '非化学农药监管', provinces: ['福建', '浙江', '广东', '云南'], color: '#50E3C2' },
  { label: '茶山地貌', provinces: ['云南', '贵州', '四川', '福建'], color: '#FEC31D' },
  { label: '数字交易', provinces: ['广东', '浙江', '江苏', '上海'], color: '#FF9F43' },
  { label: '数字加工', provinces: ['福建', '云南', '安徽', '湖南'], color: '#A29BFE' },
  { label: '白茶文旅', provinces: ['福建', '浙江', '云南'], color: '#FD79A8' },
  { label: '茶文化', provinces: ['福建', '浙江', '云南', '四川', '安徽'], color: '#00CEC9' },
]

let mapInstance: AMap.Map | null = null
let currentMarkers: AMap.Marker[] = []

function setActiveNav(idx: number) {
  bottomNavItems.value.forEach((item, j) => (item.active = j === idx))
  activeNavIndex.value = idx
  updateMapMarkers()
}

function updateMapMarkers() {
  if (!mapInstance) return

  mapInstance.remove(currentMarkers)
  currentMarkers = []

  const category = navCategoryData[activeNavIndex.value]
  const matchedProvinces = mapData.filter((p) => category.provinces.includes(p.name))

  for (const province of matchedProvinces) {
    const marker = new window.AMap!.Marker({
      position: new window.AMap!.LngLat(province.cp[0], province.cp[1]),
      content: `<div style="text-align:center;">
        <div style="width:16px;height:16px;border-radius:50%;background:${category.color};margin:0 auto;box-shadow:0 0 12px ${category.color};"></div>
        <span style="color:#fff;font-size:14px;text-shadow:0 0 4px rgba(0,0,0,0.8);">${province.name}</span>
      </div>`,
      offset: new window.AMap!.Pixel(-20, -20),
    })
    currentMarkers.push(marker)
  }

  mapInstance.add(currentMarkers)
}

// ==================== 产量溯源数据 ====================
type TimeRange = 'day' | 'month' | 'year'

const clTimeRange = ref<TimeRange>('day')
const clData: Record<TimeRange, number[]> = {
  day: [10, 10, 10, 10],
  month: [300, 300, 300, 300],
  year: [3650, 3650, 3650, 3650],
}

interface StatItem {
  label: string
  value: number
  unit: string
  decimals?: number
}

const clStats = computed<StatItem[]>(() => {
  const data = clData[clTimeRange.value]
  return [
    { label: '赋码量', value: data[0], unit: '个', decimals: 2 },
    { label: '消费者溯源量', value: data[1], unit: '次', decimals: 1 },
    { label: '企业溯源标量', value: data[2], unit: '个', decimals: 1 },
    { label: '农产品溯源标量', value: data[3], unit: '个', decimals: 1 },
  ]
})

// ==================== 茶叶品种配置 ====================
interface TeaVariety {
  title: string
  data: TraceData
}

const teaVarieties: TeaVariety[] = [
  {
    title: '银针溯源',
    data: {
      code: [
        [
          [2, 9, 13, 9, 20],
          [2.12, 1.23, 3.11, 2.21, 3.23],
          [423, 529, 543, 639, 420],
        ],
        [
          [22, 93, 3, 94, 120],
          [22.12, 31.23, 23.11, 12.21, 43.23],
          [422, 529, 543, 139, 420],
        ],
        [
          [221, 321, 123, 521, 210],
          [221.22, 331.23, 523.11, 112.21, 343.23],
          [323, 229, 454, 339, 343],
        ],
      ],
      product: [
        [
          [3, 2, 6, 13, 10],
          [2.12, 1.23, 3.11, 2.21, 3.23],
          [423, 529, 543, 639, 420],
        ],
        [
          [1, 93, 3, 94, 120],
          [22.12, 31.23, 23.11, 12.21, 43.23],
          [422, 529, 543, 139, 420],
        ],
        [
          [1, 321, 123, 521, 210],
          [221.22, 331.23, 523.11, 112.21, 343.23],
          [323, 229, 454, 339, 343],
        ],
      ],
    },
  },
  {
    title: '牡丹溯源',
    data: {
      code: [
        [
          [2, 9, 13, 9, 20],
          [2.12, 1.23, 3.11, 2.21, 3.23],
          [423, 529, 543, 639, 420],
        ],
        [
          [22, 93, 3, 94, 120],
          [22.12, 31.23, 23.11, 12.21, 43.23],
          [422, 529, 543, 139, 420],
        ],
        [
          [221, 321, 123, 521, 210],
          [221.22, 331.23, 523.11, 112.21, 343.23],
          [323, 229, 454, 339, 343],
        ],
      ],
      product: [
        [
          [1, 2, 6, 13, 10],
          [2.12, 1.23, 3.11, 2.21, 3.23],
          [423, 529, 543, 639, 420],
        ],
        [
          [22, 93, 3, 94, 120],
          [22.12, 31.23, 23.11, 12.21, 43.23],
          [422, 529, 543, 139, 420],
        ],
        [
          [221, 321, 123, 521, 210],
          [221.22, 331.23, 523.11, 112.21, 343.23],
          [323, 229, 454, 339, 343],
        ],
      ],
    },
  },
  {
    title: '寿眉溯源',
    data: {
      code: [
        [
          [2, 9, 13, 9, 20],
          [2.12, 1.23, 3.11, 2.21, 3.23],
          [423, 529, 543, 639, 420],
        ],
        [
          [22, 93, 3, 94, 120],
          [22.12, 31.23, 23.11, 12.21, 43.23],
          [422, 529, 543, 139, 420],
        ],
        [
          [221, 321, 123, 521, 210],
          [221.22, 331.23, 523.11, 112.21, 343.23],
          [323, 229, 454, 339, 343],
        ],
      ],
      product: [
        [
          [3, 2, 6, 13, 10],
          [2.12, 1.23, 3.11, 2.21, 3.23],
          [423, 529, 543, 639, 420],
        ],
        [
          [22, 93, 3, 94, 120],
          [22.12, 31.23, 23.11, 12.21, 43.23],
          [422, 529, 543, 139, 420],
        ],
        [
          [221, 321, 123, 521, 210],
          [221.22, 331.23, 523.11, 112.21, 343.23],
          [323, 229, 454, 339, 343],
        ],
      ],
    },
  },
  {
    title: '贡眉溯源',
    data: {
      code: [
        [
          [2, 9, 13, 9, 20],
          [2.12, 1.23, 3.11, 2.21, 3.23],
          [423, 529, 543, 639, 420],
        ],
        [
          [22, 93, 3, 94, 120],
          [22.12, 31.23, 23.11, 12.21, 43.23],
          [422, 529, 543, 139, 420],
        ],
        [
          [221, 321, 123, 521, 210],
          [221.22, 331.23, 523.11, 112.21, 343.23],
          [323, 229, 454, 339, 343],
        ],
      ],
      product: [
        [
          [3, 2, 6, 13, 10],
          [2.12, 1.23, 3.11, 2.21, 3.23],
          [423, 529, 543, 639, 420],
        ],
        [
          [22, 93, 3, 94, 120],
          [22.12, 31.23, 23.11, 12.21, 43.23],
          [422, 529, 543, 139, 420],
        ],
        [
          [221, 321, 123, 521, 210],
          [221.22, 331.23, 523.11, 112.21, 343.23],
          [323, 229, 454, 339, 343],
        ],
      ],
    },
  },
]

// ==================== 中间顶部统计 ====================
const centerStats = [
  { amount: 3, value: 3, label: '溯源茶叶' },
  { amount: 20, value: 20, label: '溯源茶叶' },
  { amount: 64, value: 64, label: '溯源茶叶' },
  { amount: 321, value: 321, label: '溯源茶叶' },
]

// ==================== 主体溯源 ====================
const subjectStats = [
  { percent: 0.05, count: 3, label: '企业溯源码' },
  { percent: 0.05, count: 3, label: '农产品溯源码' },
]

const subjectDetail = [
  { value: 34.53, unit: '个' },
  { value: 23990.81, unit: '千克' },
]

// ==================== 高德地图 ====================
const mapRef = ref<HTMLDivElement | null>(null)

const mapData = [
  { name: '新疆', cp: [84.9023, 41.748] },
  { name: '西藏', cp: [88.7695, 31.6846] },
  { name: '内蒙古', cp: [110.5977, 40.3408] },
  { name: '青海', cp: [96.2402, 35.4199] },
  { name: '四川', cp: [102.9199, 30.1904] },
  { name: '黑龙江', cp: [128.1445, 45.5156] },
  { name: '甘肃', cp: [103.9129, 33.5] },
  { name: '云南', cp: [101.8652, 23.1807] },
  { name: '广西', cp: [108.2813, 21.6426] },
  { name: '湖南', cp: [111.5332, 25.8779] },
  { name: '陕西', cp: [108.5996, 32.6396] },
  { name: '广东', cp: [113.4668, 23.3076] },
  { name: '吉林', cp: [126.4746, 42.0938] },
  { name: '河北', cp: [115.4004, 36.5688] },
  { name: '湖北', cp: [112.2363, 29.1572] },
  { name: '贵州', cp: [106.6113, 24.9385] },
  { name: '山东', cp: [117.7402, 34.4307] },
  { name: '江西', cp: [115.5156, 26.29] },
  { name: '河南', cp: [113.4668, 32.3] },
  { name: '辽宁', cp: [122.3438, 40.0889] },
  { name: '山西', cp: [112.0121, 35.6611] },
  { name: '安徽', cp: [117.2461, 30.0361] },
  { name: '福建', cp: [118.0008, 24.2277] },
  { name: '浙江', cp: [120.0498, 27.6918] },
  { name: '江苏', cp: [120.0586, 30.915] },
  { name: '重庆', cp: [107.7539, 28.3] },
  { name: '宁夏', cp: [105.9961, 35.3096] },
  { name: '海南', cp: [109.9512, 18.3041] },
  { name: '台湾', cp: [121.0254, 22.7986] },
  { name: '天津', cp: [117.4219, 38.0189] },
  { name: '上海', cp: [121.4648, 29.2891] },
  { name: '香港', cp: [114.0578, 22.3242] },
  { name: '澳门', cp: [112.3578, 21.7242] },
]

const pointData = [
  { name: '地点一', address: [115, 40], amount: 20 },
  { name: '地点二', address: [121, 41], amount: 120 },
  { name: '地点三', address: [122, 42], amount: 220 },
  { name: '地点四', address: [123, 43], amount: 320 },
]

function initMap() {
  if (!mapRef.value || !window.AMap) return

  const AMap = window.AMap
  const roadNet = new AMap.TileLayer.RoadNet()
  mapInstance = new AMap.Map(mapRef.value, {
    zoom: 4,
    expandZoomRange: true,
    center: [103, 44],
    viewMode: '3D',
    zoomEnable: false,
    resizeEnable: true,
    features: ['bg', 'point', 'road'],
    layers: [new AMap.TileLayer.Satellite(), roadNet],
  })

  const baseMarkers: AMap.Marker[] = []
  for (let s = 0; s < mapData.length; s++) {
    const marker = new AMap.Marker({
      position: new AMap.LngLat(mapData[s].cp[0], mapData[s].cp[1]),
      content: `<div class="tea-area"><span>${mapData[s].name}</span></div>`,
      offset: new AMap.Pixel(-15, -20),
    })
    baseMarkers.push(marker)
  }

  for (let i = 0; i < pointData.length; i++) {
    const pointSize = Math.ceil(pointData[i].amount / 100) * 0.125
    const marker = new AMap.Marker({
      position: new AMap.LngLat(pointData[i].address[0], pointData[i].address[1]),
      content: `<div class="tea-point">
          <i style="width:${pointSize}rem;height:${pointSize}rem;"></i>
          <span>${pointData[i].amount}</span>
        </div>`,
      offset: new AMap.Pixel(-15, -20),
    })
    baseMarkers.push(marker)
  }

  mapInstance.add(baseMarkers)
  updateMapMarkers()
}

// ==================== 生命周期 ====================
onMounted(() => {
  setTimeout(() => {
    initMap()
  }, 100)
})
</script>

<template>
  <BigScreenContainer>
    <div
      class="w-full h-full flex flex-col bg-[linear-gradient(180deg,#0a1628_0%,#0d2137_50%,#0a1e3d_100%)] bg-cover bg-center"
    >
      <BigScreenHeader title="茶叶种植大数据溯源平台" />

      <!-- 主体内容 -->
      <main class="flex-1 min-h-0 px-5 pb-5 flex gap-4">
        <!-- 左侧面板 -->
        <div class="w-[28%] flex flex-col gap-[30px] z-[99] shrink-0">
          <!-- 产量溯源 -->
          <DatavPanel title="产量溯源" :border-box="DatavBorderBox" type="12">
            <template #decoration>
              <DatavDecorations type="1" />
            </template>
            <div class="flex flex-col h-full">
              <div class="flex items-center justify-between px-4 mb-2">
                <div class="flex gap-1 bg-[rgba(75,126,254,0.16)] rounded-[17px] p-[2px]">
                  <button
                    v-for="range in ['day', 'month', 'year'] as const"
                    :key="range"
                    class="px-3 py-1 rounded-[17px] text-[17px] cursor-pointer transition-colors"
                    :class="
                      clTimeRange === range
                        ? 'bg-[#4b7efe] text-white'
                        : 'text-white hover:text-[#4b7efe]'
                    "
                    @click="clTimeRange = range"
                  >
                    {{ range === 'day' ? '日' : range === 'month' ? '月' : '年' }}
                  </button>
                </div>
                <button
                  class="w-[146px] h-[60px] bg-[linear-gradient(90deg,#1a5276,#2980b9)] bg-cover bg-no-repeat border-none cursor-pointer"
                />
              </div>
              <div class="flex-1 flex flex-wrap justify-between px-[30px] pt-[38px]">
                <div
                  v-for="(stat, idx) in clStats"
                  :key="idx"
                  class="w-[250px] h-[80px] mb-[34px] pl-[73px] pt-[10px] flex flex-col justify-center"
                  :class="[
                    idx === 0 ? 'bg-[url(\'/images/bigscreen/mainl-4.png\')] bg-cover' : '',
                    idx === 1 ? 'bg-[url(\'/images/bigscreen/mainl-3.png\')] bg-cover' : '',
                    idx === 2 ? 'bg-[url(\'/images/bigscreen/mainl-2.png\')] bg-cover' : '',
                    idx === 3 ? 'bg-[url(\'/images/bigscreen/mainl-1.png\')] bg-cover' : '',
                  ]"
                >
                  <span class="text-[17px] text-[#a0a9c0] whitespace-nowrap">{{ stat.label }}</span>
                  <p class="text-[17px] text-[#4B7EFE] mt-1">
                    <DatavCountTo
                      :end-val="stat.value"
                      :decimals="stat.decimals || 0"
                      :duration="3000"
                      class="text-[25px] font-medium"
                    />
                    <span class="ml-1">{{ stat.unit }}</span>
                  </p>
                </div>
              </div>
            </div>
          </DatavPanel>

          <!-- 银针溯源 + 牡丹溯源 -->
          <TeaVarietyPanel
            v-for="variety in teaVarieties.slice(0, 2)"
            :key="variety.title"
            :title="variety.title"
            :data="variety.data"
          />
        </div>

        <!-- 中间区域 -->
        <div class="flex-1 flex flex-col z-[99] min-w-0 shrink-0">
          <!-- 顶部统计卡片 -->
          <div class="w-full mb-[20px] flex justify-between gap-[20px] shrink-0">
            <div
              v-for="(stat, idx) in centerStats"
              :key="idx"
              class="flex-1 h-[200px] rounded-xl overflow-hidden relative transition-all duration-300 hover:scale-105"
              :class="[
                idx === 0
                  ? 'bg-gradient-to-br from-[#4B7EFE]/20 to-[#4B7EFE]/5 border border-[#4B7EFE]/30'
                  : '',
                idx === 1
                  ? 'bg-gradient-to-br from-[#00FFEA]/20 to-[#00FFEA]/5 border border-[#00FFEA]/30'
                  : '',
                idx === 2
                  ? 'bg-gradient-to-br from-[#FEC31D]/20 to-[#FEC31D]/5 border border-[#FEC31D]/30'
                  : '',
                idx === 3
                  ? 'bg-gradient-to-br from-[#917CFF]/20 to-[#917CFF]/5 border border-[#917CFF]/30'
                  : '',
              ]"
            >
              <div
                class="absolute top-0 left-1/2 -translate-x-1/2 w-[120px] h-[120px] rounded-full blur-3xl opacity-20"
                :class="[
                  idx === 0 ? 'bg-[#4B7EFE]' : '',
                  idx === 1 ? 'bg-[#00FFEA]' : '',
                  idx === 2 ? 'bg-[#FEC31D]' : '',
                  idx === 3 ? 'bg-[#917CFF]' : '',
                ]"
              ></div>

              <div class="relative z-10 pt-[40px] flex flex-col items-center h-full">
                <p
                  class="w-full text-[17px] font-medium leading-[40px] text-center pt-[8px] pb-[4px] mb-[12px]"
                  :class="[
                    idx === 0 ? 'text-[#4B7EFE]' : '',
                    idx === 1 ? 'text-[#00FFEA]' : '',
                    idx === 2 ? 'text-[#FEC31D]' : '',
                    idx === 3 ? 'text-[#917CFF]' : '',
                  ]"
                >
                  <DatavCountTo
                    :end-val="stat.amount"
                    :decimals="1"
                    :duration="3000"
                    class="text-[32px] font-normal mr-[5px]"
                    :class="[
                      idx === 0 ? 'text-[#4B7EFE]' : '',
                      idx === 1 ? 'text-[#00FFEA]' : '',
                      idx === 2 ? 'text-[#FEC31D]' : '',
                      idx === 3 ? 'text-[#917CFF]' : '',
                    ]"
                  />
                  吨
                </p>
                <p
                  class="w-full text-[17px] font-medium leading-[40px] text-center pt-[8px] pb-[4px] mb-[12px]"
                  :class="[
                    idx === 0 ? 'text-[#4B7EFE]' : '',
                    idx === 1 ? 'text-[#00FFEA]' : '',
                    idx === 2 ? 'text-[#FEC31D]' : '',
                    idx === 3 ? 'text-[#917CFF]' : '',
                  ]"
                >
                  <DatavCountTo
                    :end-val="stat.value"
                    :decimals="1"
                    :duration="3000"
                    class="text-[32px] font-normal mr-[5px]"
                    :class="[
                      idx === 0 ? 'text-[#4B7EFE]' : '',
                      idx === 1 ? 'text-[#00FFEA]' : '',
                      idx === 2 ? 'text-[#FEC31D]' : '',
                      idx === 3 ? 'text-[#917CFF]' : '',
                    ]"
                  />
                  万元
                </p>
                <p class="text-[#adf3e6] text-center text-[16px] font-medium">{{ stat.label }}</p>
              </div>
            </div>
          </div>

          <!-- 地图区域 -->
          <div
            class="flex-1 w-full relative min-h-0 rounded-lg border border-[#4B7EFE]/20 overflow-hidden shadow-2xl bg-gradient-to-b from-[rgba(0,60,120,0.3)] to-[rgba(0,30,60,0.1)]"
          >
            <h2
              class="absolute top-0 left-0 w-[400px] h-[45px] bg-gradient-to-r from-[rgba(0,80,160,0.8)] to-[rgba(0,40,80,0.4)] text-[20px] font-medium text-white leading-[45px] pl-[20px] z-[999] rounded-tr-lg shadow-lg"
            >
              市场流向分析
            </h2>
            <div ref="mapRef" class="w-full h-full" />
          </div>

          <!-- 底部导航 -->
          <div class="shrink-0 mt-[15px]">
            <ul class="w-full flex justify-between gap-[10px]">
              <li
                v-for="(item, idx) in bottomNavItems"
                :key="idx"
                class="flex-1 cursor-pointer text-center transition-all duration-300"
                :class="item.active ? 'transform scale-105' : ''"
                @click="setActiveNav(idx)"
              >
                <div class="w-full h-[50px] mb-[8px] flex items-center justify-center">
                  <div
                    class="w-[60px] h-[50px] rounded-lg flex items-center justify-center transition-all duration-300"
                    :class="
                      item.active
                        ? 'bg-gradient-to-br from-[#ffb63b]/30 to-[#adf3e6]/20 border-2 border-[#ffb63b]/50 shadow-lg shadow-[#ffb63b]/30'
                        : 'bg-[rgba(255,182,59,0.1)] border border-[#adf3e6]/20 hover:bg-[rgba(255,182,59,0.2)]'
                    "
                  >
                    <span class="text-[24px]">
                      {{ ['🔍', '🐛', '🧪', '🏔️', '💰', '🏭', '🎭', '🍵'][idx] }}
                    </span>
                  </div>
                </div>
                <span
                  class="block w-full text-[14px] font-medium leading-[16px] text-center whitespace-nowrap transition-all duration-300"
                  :class="
                    item.active
                      ? 'bg-gradient-to-b from-[#ffb63b] to-[#adf3e6] bg-clip-text text-transparent font-bold'
                      : 'text-[#adf3e6]'
                  "
                >
                  {{ item.name }}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <!-- 右侧面板 -->
        <div class="w-[28%] flex flex-col gap-[30px] z-[99] shrink-0">
          <!-- 寿眉溯源 + 贡眉溯源 -->
          <TeaVarietyPanel
            v-for="variety in teaVarieties.slice(2, 4)"
            :key="variety.title"
            :title="variety.title"
            :data="variety.data"
          />

          <!-- 主体溯源 -->
          <DatavPanel title="主体溯源" :border-box="DatavBorderBox" type="12">
            <template #decoration>
              <DatavDecorations type="1" />
            </template>
            <div class="flex flex-col h-full">
              <div class="flex justify-between px-[52px] pt-[18px]">
                <div
                  v-for="(stat, idx) in subjectStats"
                  :key="idx"
                  class="w-[230px] h-[115px] mb-[22px] pt-[5px] flex flex-col items-end pr-[28px]"
                  :class="
                    idx === 0
                      ? 'bg-[url(\'/images/bigscreen/mainr-1.png\')] bg-cover'
                      : 'bg-[url(\'/images/bigscreen/mainr-2.png\')] bg-cover'
                  "
                >
                  <p class="w-full text-[20px] text-white leading-[25px] text-right">
                    <DatavCountTo
                      :end-val="stat.percent"
                      :decimals="2"
                      :duration="3000"
                      class="font-normal"
                    />
                    %
                  </p>
                  <span class="block w-full text-[20px] text-white leading-[20px] text-right">
                    <DatavCountTo :end-val="stat.count" :duration="3000" class="font-normal" />
                    户
                  </span>
                </div>
              </div>
              <div class="w-full h-[100px]">
                <div class="w-full flex justify-between px-[80px] pl-[50px]">
                  <p
                    v-for="(detail, idx) in subjectDetail"
                    :key="idx"
                    class="w-[187px] h-[40px] text-[17px] font-medium leading-[40px] text-center"
                    :class="idx === 0 ? 'text-[#4B7EFE]' : 'text-[#00FFEA]'"
                  >
                    <DatavCountTo
                      :end-val="detail.value"
                      :decimals="idx === 0 ? 2 : 0"
                      :duration="3000"
                      class="text-[30px] mr-[3px] whitespace-nowrap"
                    />
                    {{ detail.unit }}
                  </p>
                </div>
                <div class="w-full flex justify-between px-[118px] pl-[76px]">
                  <span
                    v-for="(stat, idx) in subjectStats"
                    :key="idx"
                    class="text-[17px] font-normal leading-[40px]"
                    :class="idx === 0 ? 'text-[#4B7EFE]' : 'text-[#00FFEA]'"
                  >
                    {{ stat.label }}
                  </span>
                </div>
              </div>
            </div>
          </DatavPanel>
        </div>
      </main>
    </div>
  </BigScreenContainer>
</template>

<style scoped>
:deep(.tea-area) span {
  font-size: 17px;
  color: #fff;
  text-align: center;
  white-space: nowrap;
}

:deep(.tea-point) {
  position: relative;
}

:deep(.tea-point i) {
  display: block;
  background-color: #8233b8;
  border-radius: 50%;
  margin: 0 auto;
}

:deep(.tea-point span) {
  position: absolute;
  top: -25px;
  left: 0;
  display: none;
  font-size: 17px;
  color: yellow;
  text-align: center;
  white-space: nowrap;
}

:deep(.tea-point:hover span) {
  display: block;
  font-size: 42px;
  font-family: Microsoft YaHei;
  font-weight: bold;
  color: #cecece;
}
</style>
