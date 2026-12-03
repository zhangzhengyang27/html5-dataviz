<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import BigScreenContainer from '../components/BigScreenContainer.vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import PieChart from './components/PieChart.vue'
import GdMapChart from './components/GdMapChart.vue'
import BarChart from './components/BarChart.vue'
import DatavChartFrame from '@/components/datav/DatavChartFrame.vue'
import ChinaMapChart from './components/ChinaMapChart.vue'
import { cityName, geoCoordMap } from './data/cityData'

defineOptions({ name: 'LogisticsCenterPage' })
// 当前时间
const currentTime = ref('')
const currentDate = ref('')
let timer: ReturnType<typeof setInterval> | undefined = undefined

function updateTime() {
  const date = new Date()
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hours = date.getHours()
  const minute = date.getMinutes()
  const second = date.getSeconds()
  const dayOfWeek = date.getDay()
  const ampm = hours < 12 ? 'am' : 'pm'
  const weekDays = ['日', '一', '二', '三', '四', '五', '六']

  currentTime.value = `${String(hours).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`
  currentDate.value = `${year}/${month}/${day} ${ampm} 周${weekDays[dayOfWeek]}`
}

// 饼图数据
const pieData = ref([
  { name: '顺丰', value: 192581, percent: '30.87' },
  { name: '京东', value: 215635, percent: '34.08' },
  { name: 'EMS', value: 224585, percent: '35.05' },
])

const startColor = [
  '#0e94eb',
  '#c440ef',
  '#efb013',
  '#2fda07',
  '#d8ef13',
  '#2e4af8',
  '#0eebc4',
  '#f129b1',
  '#17defc',
  '#f86363',
]

// 广东地图数据
const gdMapData = ref([
  { name: '广州市', value: 120057.34 },
  { name: '韶关市', value: 15477.48 },
  { name: '深圳市', value: 131686.1 },
  { name: '珠海市', value: 6992.6 },
  { name: '汕头市', value: 44045.49 },
  { name: '佛山市', value: 40689.64 },
  { name: '江门市', value: 37659.78 },
  { name: '湛江市', value: 45180.97 },
  { name: '茂名市', value: 5204.26 },
  { name: '肇庆市', value: 21900.9 },
  { name: '惠州市', value: 4918.26 },
  { name: '梅州市', value: 5881.84 },
  { name: '汕尾市', value: 4178.01 },
  { name: '河源市', value: 2227.92 },
  { name: '阳江市', value: 2180.98 },
  { name: '清远市', value: 9172.94 },
  { name: '东莞市', value: 3368 },
  { name: '中山市', value: 306.98 },
  { name: '潮州市', value: 810.66 },
  { name: '揭阳市', value: 542.2 },
  { name: '云浮市', value: 256.38 },
])

// 柱状图数据
const barType = ref(1)
const barData = computed(() => {
  if (barType.value === 1) {
    return [
      { name: '入库件', value: 584 },
      { name: '滞留件', value: 152 },
      { name: '丢失件', value: 100 },
      { name: '正常件', value: 689 },
      { name: '派送件', value: 200 },
      { name: '自提件', value: 121 },
      { name: '退签件', value: 92 },
    ]
  } else {
    return [
      { name: '入库件', value: 568 },
      { name: '丢失件', value: 287 },
      { name: '滞留件', value: 120 },
      { name: '撤销件', value: 152 },
      { name: '出库件', value: 125 },
      { name: '正常件', value: 122 },
    ]
  }
})

// 中国地图数据
const chinaMapData = ref([
  { name: '天津市', value: 178546 },
  { name: '湖南省', value: 125687 },
  { name: '福建省', value: 78452 },
  { name: '北京市', value: 57841 },
  { name: '江苏省', value: 45879 },
  { name: '海南', value: 28584 },
  { name: '四川省', value: 14852 },
  { name: '浙江省', value: 12589 },
  { name: '重庆市', value: 5261 },
  { name: '香港特别行政区', value: 2563 },
  { name: '内蒙古', value: 856 },
])

// 排名列表显示名：超长行政区名缩写，避免折行溢出
function formatRegionName(name: string): string {
  return name
    .replace('特别行政区', '')
    .replace('壮族自治区', '')
    .replace('回族自治区', '')
    .replace('维吾尔自治区', '')
    .replace('自治区', '')
}

// 城市筛选
const cityFilter = ref('全网')
const cityLetterFilter = ref(0)
const letterFilters = ['全网', 'ABCDE', 'FGHIJ', 'KLMNO', 'PQRST', 'UVWXYZ']
const patt = [/[a-z]/i, /[a-e]/i, /[f-j]/i, /[k-o]/i, /[p-t]/i, /[u-z]/i]

const filteredCities = computed(() => {
  if (cityLetterFilter.value === 0) {
    return cityName
  }
  return cityName.filter((city) => patt[cityLetterFilter.value].test(city.firstP))
})

// 收入/支出切换
const dataType = ref('income')
const totalProfit = computed(() => {
  return dataType.value === 'income' ? '123,456.5元' : '32,111.4元'
})

// 表格数据
const tableView = ref('chart')
const tableData = computed(() => {
  if (barType.value === 1) {
    return {
      dphData1: 584,
      dphData2: 841,
      dphData3: 689,
      dphData4: 100,
      dphData5: 152,
      dphData6: 321,
      dphData7: 200,
      dphData8: 121,
      dphData9: 92,
    }
  } else {
    return {
      mailData1: 568,
      mailData2: 242,
      mailData3: 287,
      mailData4: 120,
      mailData5: 152,
      mailData6: 125,
      mailData7: 122,
    }
  }
})

// 值班信息
const dutyInfo = ref({
  name: '张三',
  date: '2026/06/23',
  leader: '李四',
})

onMounted(() => {
  updateTime()
  timer = setInterval(updateTime, 1000)
})

onUnmounted(() => {
  clearInterval(timer)
})
</script>

<style scoped>
/* 左侧区域背景 */
.bg-left-gradient {
  background: linear-gradient(
    180deg,
    rgba(14, 148, 235, 0.08) 0%,
    rgba(14, 148, 235, 0.03) 50%,
    rgba(14, 148, 235, 0.08) 100%
  );
  border-right: 1px solid rgba(14, 148, 235, 0.2);
  position: relative;
}

.bg-left-gradient::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 1px;
  height: 100%;
  background: linear-gradient(180deg, transparent 0%, #0e94eb 50%, transparent 100%);
  animation: borderGlow 3s ease-in-out infinite;
}

/* 右侧区域背景 */
.bg-right-gradient {
  background: linear-gradient(
    180deg,
    rgba(14, 148, 235, 0.08) 0%,
    rgba(14, 148, 235, 0.03) 50%,
    rgba(14, 148, 235, 0.08) 100%
  );
  border-left: 1px solid rgba(14, 148, 235, 0.2);
  position: relative;
}

.bg-right-gradient::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 1px;
  height: 100%;
  background: linear-gradient(180deg, transparent 0%, #0e94eb 50%, transparent 100%);
  animation: borderGlow 3s ease-in-out infinite;
}

@keyframes borderGlow {
  0%,
  100% {
    opacity: 0.3;
  }
  50% {
    opacity: 1;
  }
}

/* 标题样式 */
.main-title {
  background: linear-gradient(90deg, transparent 0%, rgba(0, 180, 255, 0.3) 50%, transparent 100%);
  position: relative;
  overflow: hidden;
}

.main-title::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent 0%, #0e94eb 50%, transparent 100%);
  animation: titleLine 2s ease-in-out infinite;
}

@keyframes titleLine {
  0%,
  100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

/* 时间天气面板 */
.time-weather-panel {
  border: 1px solid #257dff;
  background: linear-gradient(135deg, rgba(14, 148, 234, 0.1) 0%, rgba(14, 148, 234, 0.05) 100%);
  box-shadow:
    0 0 20px rgba(14, 148, 234, 0.2),
    inset 0 0 20px rgba(14, 148, 234, 0.1);
  position: relative;
  overflow: hidden;
}

.time-weather-panel::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: linear-gradient(45deg, transparent 30%, rgba(14, 148, 234, 0.1) 50%, transparent 70%);
  animation: panelShine 4s linear infinite;
}

@keyframes panelShine {
  0% {
    transform: translate(0, 0);
  }
  100% {
    transform: translate(50%, 50%);
  }
}

.time-display {
  font-family: 'Courier New', monospace;
  text-shadow: 0 0 10px rgba(205, 221, 247, 0.8);
  animation: timeGlow 2s ease-in-out infinite;
}

@keyframes timeGlow {
  0%,
  100% {
    text-shadow: 0 0 10px rgba(205, 221, 247, 0.8);
  }
  50% {
    text-shadow:
      0 0 20px rgba(205, 221, 247, 1),
      0 0 30px rgba(14, 148, 234, 0.6);
  }
}

/* 按钮样式 */
.toggle-button {
  border: 1px solid #257dff;
  background: linear-gradient(135deg, rgba(14, 148, 234, 0.1) 0%, rgba(14, 148, 234, 0.05) 100%);
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
  position: relative;
  overflow: hidden;
}

.toggle-button::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent 0%, rgba(14, 148, 234, 0.3) 50%, transparent 100%);
  transition: left 0.5s ease;
}

.toggle-button:hover::before {
  left: 100%;
}

.toggle-button:hover {
  border-color: #00d4ff;
  box-shadow: 0 0 15px rgba(0, 212, 255, 0.4);
  transform: translateY(-2px);
}

.toggle-button--active {
  background: linear-gradient(135deg, #0e94eb 0%, #00d4ff 100%);
  box-shadow:
    0 0 20px rgba(14, 148, 235, 0.6),
    inset 0 0 10px rgba(255, 255, 255, 0.2);
  border-color: #00d4ff;
}

.toggle-button--active::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 120%;
  height: 120%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.3) 0%, transparent 70%);
  transform: translate(-50%, -50%);
  animation: buttonPulse 2s ease-in-out infinite;
}

@keyframes buttonPulse {
  0%,
  100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

/* 城市选择器 */
.city-filter {
  border: 1px solid #257dff;
  background: linear-gradient(135deg, rgba(14, 148, 234, 0.15) 0%, rgba(14, 148, 234, 0.05) 100%);
  box-shadow: 0 0 15px rgba(14, 148, 234, 0.3);
  backdrop-filter: blur(10px);
}

.city-filter-button {
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
  border-radius: 4px;
}

.city-filter-button:hover {
  background: rgba(14, 148, 234, 0.4);
  box-shadow: 0 0 10px rgba(14, 148, 234, 0.5);
  transform: scale(1.05);
}

.city-filter-button--active {
  background: linear-gradient(135deg, #257dff 0%, #00d4ff 100%);
  box-shadow: 0 0 12px rgba(14, 148, 234, 0.6);
}

/* 排名列表 */
.ranking-list {
  border: 1px solid #257dff;
  background: linear-gradient(135deg, rgba(14, 148, 235, 0.15) 0%, rgba(14, 148, 235, 0.05) 100%);
  box-shadow: 0 0 20px rgba(14, 148, 234, 0.3);
  backdrop-filter: blur(10px);
}

.ranking-header {
  background: linear-gradient(90deg, rgba(14, 148, 235, 0.8) 0%, rgba(14, 148, 235, 0.6) 100%);
  box-shadow: 0 2px 10px rgba(14, 148, 235, 0.4);
}

.ranking-row {
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
  border-bottom: 1px solid rgba(14, 148, 235, 0.1);
}

.ranking-row:hover {
  background: linear-gradient(90deg, rgba(14, 148, 235, 0.3) 0%, rgba(14, 148, 235, 0.1) 100%);
  transform: translateX(5px);
  box-shadow: 0 0 15px rgba(14, 148, 234, 0.4);
}

/* 表格样式 */
.data-table {
  border: 1px solid #257dff;
  background: linear-gradient(135deg, rgba(14, 148, 234, 0.05) 0%, rgba(14, 148, 234, 0.02) 100%);
  box-shadow: 0 0 15px rgba(14, 148, 234, 0.2);
}

.data-table-row {
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.data-table-row:hover {
  background: linear-gradient(90deg, rgba(14, 148, 234, 0.3) 0%, rgba(14, 148, 234, 0.1) 100%);
  box-shadow: inset 0 0 10px rgba(14, 148, 234, 0.2);
}

/* 值班信息面板 */
.duty-panel {
  background: linear-gradient(135deg, rgba(14, 148, 234, 0.2) 0%, rgba(14, 148, 234, 0.1) 100%);
  border: 1px solid #257dff;
  box-shadow:
    0 0 20px rgba(14, 148, 234, 0.3),
    inset 0 0 20px rgba(14, 148, 234, 0.1);
  position: relative;
  overflow: hidden;
}

.duty-panel::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent 0%, #0e94eb 50%, transparent 100%);
  animation: dutyLine 3s ease-in-out infinite;
}

@keyframes dutyLine {
  0%,
  100% {
    opacity: 0.5;
    transform: scaleX(0.5);
  }
  50% {
    opacity: 1;
    transform: scaleX(1);
  }
}

/* 收入/支出显示 */
.profit-display {
  font-family: 'Courier New', monospace;
  text-shadow: 0 0 15px rgba(205, 221, 247, 0.8);
  animation: profitGlow 2s ease-in-out infinite;
}

@keyframes profitGlow {
  0%,
  100% {
    text-shadow: 0 0 15px rgba(205, 221, 247, 0.8);
  }
  50% {
    text-shadow:
      0 0 25px rgba(205, 221, 247, 1),
      0 0 35px rgba(14, 148, 234, 0.6);
  }
}
</style>

<template>
  <BigScreenContainer>
    <div
      class="w-full h-full flex flex-row overflow-hidden bg-[linear-gradient(180deg, #0a1628 0%, #0d2137 50%, #0a1e3d 100%)] bg-cover bg-center"
    >
      <!-- 左侧区域 -->
      <div class="w-[28%] h-full flex flex-col bg-left-gradient">
        <!-- 当前到件量 -->
        <div class="flex-[2] min-h-0 flex items-center justify-center p-4">
          <DatavBorderBox type="12" class="w-full h-full">
            <div class="w-full h-full flex flex-col items-center justify-center">
              <div class="text-[#257dff] text-[20px] font-bold mb-2">当前到件量</div>
              <div class="text-white text-[46px] font-bold">123,456,789</div>
            </div>
          </DatavBorderBox>
        </div>

        <!-- 派件入库量占比 -->
        <div class="flex-[3.5] min-h-0 flex flex-col p-4">
          <DatavPanel title="派件入库量占比" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="w-full h-full flex">
              <div class="w-1/2 h-full">
                <PieChart :data="pieData" />
              </div>
              <div class="w-1/2 h-full flex items-center">
                <div class="w-full">
                  <div
                    v-for="(item, index) in pieData"
                    :key="index"
                    class="flex items-center justify-between mb-2 text-[#cdddf7] text-[14px]"
                  >
                    <div class="flex items-center gap-2">
                      <span
                        class="w-3 h-3 rounded-sm"
                        :style="{ backgroundColor: startColor[index] }"
                      ></span>
                      <span>{{ item.name }}</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="text-[#fff]">{{ item.value }}</span>
                      <span :style="{ color: startColor[index] }">{{ item.percent }}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </DatavPanel>
        </div>

        <!-- 广东省寄派件数据 -->
        <div class="flex-[4] min-h-0 flex flex-col p-4">
          <DatavPanel title="广东省寄派件数据" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="w-full h-full">
              <GdMapChart :data="gdMapData" />
            </div>
          </DatavPanel>
        </div>
      </div>

      <!-- 中间区域 -->
      <div class="w-[44%] h-full flex flex-col">
        <!-- 标题 -->
        <div class="h-[9%] shrink-0 flex items-center justify-center main-title">
          <h1 class="text-[#cdddf7] text-[40px] font-bold tracking-[5px]">智慧物流服务中心</h1>
        </div>

        <!-- 天气和时间 -->
        <div class="h-[15%] shrink-0 flex items-center justify-center gap-4">
          <div class="w-[410px] max-w-full h-[100px] time-weather-panel">
            <div
              class="w-[219px] h-[65px] border-r-2 border-[#cdddf7] flex flex-col justify-center"
            >
              <p class="time-display text-[#cdddf7] text-[42px] leading-none text-center">
                {{ currentTime }}
              </p>
              <p class="text-[#cdddf7] text-[16px] text-center">{{ currentDate }}</p>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-[40px]">🌤️</span>
              <div class="text-[#cdddf7]">
                <p class="text-[16px] text-white">多云</p>
                <p class="text-[12px]">16-22℃</p>
                <p class="text-[12px]">深圳市南山区</p>
              </div>
            </div>
          </div>
          <div
            class="h-[110px] w-full"
            style="
              background: linear-gradient(90deg, transparent, rgba(0, 180, 255, 0.3), transparent);
            "
          ></div>
          <div class="w-[340px] h-[110px] relative">
            <div class="flex gap-2 mb-2">
              <button
                v-for="type in [1, 2]"
                :key="type"
                class="toggle-button px-4 py-1 text-[#cdddf7] text-[18px] cursor-pointer"
                :class="{ 'toggle-button--active': barType === type }"
                @click="barType = type"
              >
                {{ type === 1 ? '派件' : '寄件' }}
              </button>
            </div>
          </div>
        </div>

        <!-- 中国地图 -->
        <div class="flex-1 min-h-0 relative">
          <ChinaMapChart :data="chinaMapData" :type="barType" :geo-coord-map="geoCoordMap" />

          <!-- 城市选择 -->
          <div class="city-filter absolute top-0 left-0 w-[180px]">
            <p
              class="h-[40px] leading-[40px] text-center border-b border-[#257dff] text-[18px] text-[#cdddf7]"
            >
              <span class="text-[#d09d26]">{{ cityFilter }}</span
              >到珠海
            </p>
            <div class="flex flex-wrap justify-around">
              <button
                v-for="(filter, index) in letterFilters"
                :key="index"
                class="city-filter-button px-1 py-[2px] text-[14px] text-white cursor-pointer"
                :class="{ 'city-filter-button--active': cityLetterFilter === index }"
                @click="cityLetterFilter = index"
              >
                {{ filter }}
              </button>
            </div>
            <div class="h-[100px] flex flex-wrap justify-start overflow-y-auto">
              <button
                v-for="city in filteredCities"
                :key="city.ProID"
                class="city-filter-button px-[5px] py-[2px] text-[14px] text-white cursor-pointer"
                @click="cityFilter = city.name"
              >
                {{ city.name }}
              </button>
            </div>
          </div>

          <!-- 排名列表 -->
          <div class="ranking-list absolute left-0 bottom-5 w-[250px]">
            <div
              class="ranking-header h-[40px] leading-[40px] flex items-center justify-around text-[20px] text-white"
            >
              <span></span>
              <p>城市</p>
              <p>派件</p>
            </div>
            <div
              v-for="(item, index) in chinaMapData.slice(0, 10)"
              :key="index"
              class="ranking-row h-[30px] leading-[30px] flex items-center justify-around text-[18px] text-[rgba(255,255,255,0.7)]"
              :class="{ 'bg-[rgba(14,148,235,0.102)]': index % 2 === 1 }"
            >
              <span class="flex-1 text-center">{{ index + 1 }}</span>
              <p class="flex-[2] text-center whitespace-nowrap overflow-hidden text-ellipsis">
                {{ formatRegionName(item.name) }}
              </p>
              <p class="flex-[2] text-center whitespace-nowrap">{{ item.value }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧区域 -->
      <div class="w-[28%] h-full flex flex-col bg-right-gradient">
        <!-- 派件/寄件数据 -->
        <div class="flex-[4] min-h-0 flex flex-col pt-2 p-4">
          <DatavPanel title="派件数据" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="w-full h-full flex flex-col">
              <div class="flex items-center justify-between mb-2">
                <div class="flex gap-2">
                  <button
                    v-for="type in [1, 2]"
                    :key="type"
                    class="toggle-button px-4 py-1 text-[#cdddf7] text-[18px] cursor-pointer"
                    :class="{ 'toggle-button--active': barType === type }"
                    @click="barType = type"
                  >
                    {{ type === 1 ? '派件' : '寄件' }}
                  </button>
                </div>
                <button
                  class="flex items-center gap-1 text-[#cdddf7] hover:text-white cursor-pointer"
                  @click="tableView = tableView === 'chart' ? 'table' : 'chart'"
                >
                  <span class="text-[16px]"></span>
                  <span>{{ tableView === 'chart' ? '图表' : '表格' }}</span>
                </button>
              </div>
              <p class="text-[16px] text-[#cdddf7] text-right pr-3">单位：件</p>

              <div class="flex-1 min-h-0">
                <!--
                  图表/表格共用同一块 flex 空间。切回图表时父级刚结束 display:none，
                  直接初始化 ECharts 可能拿到 0 尺寸；ChartFrame 先等真实尺寸再挂载。
                -->
                <DatavChartFrame
                  v-if="tableView === 'chart'"
                  min-height="120px"
                  loading-text="派件趋势加载中"
                >
                  <BarChart :data="barData" :type="barType" />
                </DatavChartFrame>
                <div v-else class="w-full h-full overflow-auto">
                  <table
                    v-if="barType === 1"
                    class="w-full text-[16px] border border-[#257dff] border-t-0 border-r-0"
                  >
                    <tr class="border-t border-[#257dff] bg-[rgba(14,148,234,0.1)]">
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center w-[100px]"
                      >
                        入库件
                      </td>
                      <td
                        colspan="3"
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.dphData1 }}
                      </td>
                    </tr>
                    <tr class="border-t border-[#257dff] bg-[rgba(14,148,234,0.2)]">
                      <td
                        rowspan="2"
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        在库件
                      </td>
                      <td
                        rowspan="2"
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.dphData2 }}
                      </td>
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        正常件
                      </td>
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.dphData3 }}
                      </td>
                    </tr>
                    <tr class="border-t border-[#257dff] bg-[rgba(14,148,234,0.2)]">
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        滞留件
                      </td>
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.dphData5 }}
                      </td>
                    </tr>
                    <tr class="border-t border-[#257dff] bg-[rgba(14,148,234,0.1)]">
                      <td
                        rowspan="2"
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        出库件
                      </td>
                      <td
                        rowspan="2"
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.dphData6 }}
                      </td>
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        派送件
                      </td>
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.dphData7 }}
                      </td>
                    </tr>
                    <tr class="border-t border-[#257dff] bg-[rgba(14,148,234,0.1)]">
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        自提件
                      </td>
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.dphData8 }}
                      </td>
                    </tr>
                    <tr class="border-t border-[#257dff] bg-[rgba(14,148,234,0.2)]">
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        退签件
                      </td>
                      <td
                        colspan="3"
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.dphData9 }}
                      </td>
                    </tr>
                    <tr class="border-t border-[#257dff] bg-[rgba(14,148,234,0.1)]">
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        丢失件
                      </td>
                      <td
                        colspan="3"
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.dphData4 }}
                      </td>
                    </tr>
                  </table>
                  <table
                    v-else
                    class="w-full text-[16px] border border-[#257dff] border-t-0 border-r-0"
                  >
                    <tr class="border-t border-[#257dff] bg-[rgba(14,148,234,0.1)]">
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center w-[100px]"
                      >
                        入库件
                      </td>
                      <td
                        colspan="3"
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.mailData1 }}
                      </td>
                    </tr>
                    <tr class="border-t border-[#257dff] bg-[rgba(14,148,234,0.2)]">
                      <td
                        rowspan="2"
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        在库件
                      </td>
                      <td
                        rowspan="2"
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.mailData2 }}
                      </td>
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        正常件
                      </td>
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.mailData7 }}
                      </td>
                    </tr>
                    <tr class="border-t border-[#257dff] bg-[rgba(14,148,234,0.2)]">
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        滞留件
                      </td>
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.mailData4 }}
                      </td>
                    </tr>
                    <tr class="border-t border-[#257dff] bg-[rgba(14,148,234,0.1)]">
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        出库件
                      </td>
                      <td
                        colspan="3"
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.mailData6 }}
                      </td>
                    </tr>
                    <tr class="border-t border-[#257dff] bg-[rgba(14,148,234,0.2)]">
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        丢失件
                      </td>
                      <td
                        colspan="3"
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.mailData3 }}
                      </td>
                    </tr>
                    <tr class="border-t border-[#257dff] bg-[rgba(14,148,234,0.1)]">
                      <td
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-[#cdddf7] text-center"
                      >
                        撤销件
                      </td>
                      <td
                        colspan="3"
                        class="border-r border-[#257dff] h-[40px] leading-[40px] text-white text-center"
                      >
                        {{ tableData.mailData5 }}
                      </td>
                    </tr>
                  </table>
                </div>
              </div>
            </div>
          </DatavPanel>
        </div>

        <!-- 收入/支出数据 -->
        <div class="flex-[3] min-h-0 flex flex-col p-4">
          <DatavPanel title="收入数据" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="w-full h-full flex flex-col items-center justify-center">
              <div class="flex gap-2 mb-4">
                <button
                  v-for="type in ['income', 'expend']"
                  :key="type"
                  class="toggle-button px-4 py-1 text-[#cdddf7] text-[18px] cursor-pointer"
                  :class="{ 'toggle-button--active': dataType === type }"
                  @click="dataType = type"
                >
                  {{ type === 'income' ? '收入数据' : '支出数据' }}
                </button>
              </div>
              <div class="profit-display text-[40px] text-[#cdddf7] text-center">
                {{ totalProfit }}
              </div>
            </div>
          </DatavPanel>
        </div>

        <!-- 设置 -->
        <div class="flex-[3] min-h-0 flex flex-col p-4">
          <DatavPanel title="设置" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="w-full h-full flex flex-col items-center justify-center">
              <div
                class="duty-panel w-full max-w-[490px] h-full text-white text-[18px] overflow-hidden"
              >
                <p class="text-[#cdddf7] mb-[46px] pl-[40px] pt-[46px] h-[22px] leading-[22px]">
                  <span class="text-[16px]">👨💼</span>
                  今日值班：<span class="text-white mx-[15px]">{{ dutyInfo.name }}</span
                  ><span>{{ dutyInfo.date }}</span>
                </p>
                <p class="text-[#cdddf7] pl-[40px] h-[22px] leading-[22px]">
                  <span class="text-[16px]">👥</span>
                  负责人：<span class="text-white mx-[15px]">{{ dutyInfo.leader }}</span>
                </p>
              </div>
            </div>
          </DatavPanel>
        </div>
      </div>
    </div>
  </BigScreenContainer>
</template>
