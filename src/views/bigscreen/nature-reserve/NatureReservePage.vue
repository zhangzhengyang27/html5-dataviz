<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import BigScreenContainer from '../components/BigScreenContainer.vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import DatavCountTo from '@/components/datav/DatavCountTo.vue'
import DatavScrollTable from '@/components/datav/DatavScrollTable.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import NatureChinaMap from './components/NatureChinaMap.vue'
import RealtimeChart from './components/RealtimeChart.vue'
import SoilGauge from './components/SoilGauge.vue'
import WaterBarChart from './components/WaterBarChart.vue'

defineOptions({ name: 'NatureReservePage' })
// 当前时间
const currentTime = ref('')
const currentDate = ref('')
let timer: ReturnType<typeof setInterval> | undefined = undefined

function updateTime() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  const second = String(date.getSeconds()).padStart(2, '0')
  const dayOfWeek = date.getDay()
  const weekDays = ['日', '一', '二', '三', '四', '五', '六']

  currentTime.value = `${hours}:${minute}:${second}`
  currentDate.value = `${year}-${month}-${day} 星期${weekDays[dayOfWeek]}`
}

// 顶部导航
const leftNavItems = ['首页概览', '动物多样性', '生态指标检测', '视频监控']
const rightNavItems = ['告警中心', '巡护管理', '资源保护', '系统设置']
const activeNav = ref('生态指标检测')

// 中间环境切换
const envTabs = ['气象环境', '土壤环境']
const activeEnvTab = ref('气象环境')

// 设备统计数据
const deviceStats = ref([
  { label: '设备总数', unit: '台', value: 5489, icon: 'ms:storage', color: '#00d4ff' },
  { label: '设备在线', unit: '台', value: 5236, icon: 'ms:monitoring', color: '#50e3c2' },
  { label: '设备告警', unit: '个', value: 17, icon: 'ms:notifications', color: '#ff6b6b' },
])

// 气象指标
const weatherMetrics = ref([
  { label: '空气温度', value: '32°C', icon: 'ms:device-thermostat' },
  { label: '空气湿度', value: '56%', icon: 'ms:water-drop' },
  { label: '降雨量', value: '8.4mm', icon: 'ms:rainy' },
  { label: '风速风向', value: '东南风 3级', icon: 'ms:air' },
  { label: '最新预警', value: '高温黄色预警', icon: 'ms:warning' },
  { label: '监测数据', value: '36,245', icon: 'ms:storage' },
])

// 实时监测图表数据
const realtimeMonths = ref([
  { name: '1月', value: 0 },
  { name: '2月', value: 0 },
  { name: '3月', value: 0 },
  { name: '4月', value: 0 },
  { name: '5月', value: 0 },
  { name: '6月', value: 0 },
  { name: '7月', value: 0 },
  { name: '8月', value: 0 },
  { name: '9月', value: 0 },
  { name: '10月', value: 0 },
  { name: '11月', value: 0 },
  { name: '12月', value: 0 },
])
const realtimeSeries = ref([120, 180, 250, 320, 280, 350, 420, 380, 300, 220, 160, 140])

// 地图数据
const chinaMapData = ref([
  { name: '北京', value: 820 },
  { name: '上海', value: 760 },
  { name: '广东', value: 680 },
  { name: '四川', value: 590 },
  { name: '湖北', value: 520 },
  { name: '浙江', value: 480 },
  { name: '江苏', value: 450 },
  { name: '山东', value: 420 },
  { name: '河南', value: 380 },
  { name: '湖南', value: 350 },
])

// 水文土壤实况统计
const hydrologyMetrics = ref([
  { label: '水位', value: '45', unit: 'cm', icon: 'ms:waves' },
  { label: '水质', value: 'Ⅱ类', unit: '', icon: 'ms:science' },
  { label: '水温', value: '24.5', unit: '℃', icon: 'ms:device-thermostat' },
  { label: '土壤温度', value: '26.8', unit: '℃', icon: 'ms:ac-unit' },
  { label: '土壤湿度', value: '42', unit: '%', icon: 'ms:water-drop' },
  { label: '土壤肥力', value: '中', unit: '', icon: 'ms:eco' },
])

// 土壤养分等级
const soilGradeData = ref([
  { label: '高', value: 19.28, color: '#50e3c2' },
  { label: '较高', value: 26.5, color: '#00d4ff' },
  { label: '中', value: 23.14, color: '#ffd93d' },
  { label: '低', value: 20.58, color: '#ff9f43' },
  { label: '极低', value: 10.26, color: '#ff6b6b' },
])

// 24小时水情变化
const waterLabels = ref(['0-1h', '1-2h', '2-3h', '3-4h', '4-5h', '5-6h', '6-7h', '7-8h'])
const waterData = ref([18, 25, 22, 30, 28, 35, 24, 20])

// 监测设备明细
const deviceColumns = [
  '气象监测',
  '监测区域',
  '设备状态',
  '预警状态',
  '土壤温度',
  '土壤湿度',
  '土壤肥力',
  '水质类别',
  '水位',
]
const deviceRows = ref([
  ['气象站-A01', '洋湖湿地东区', '在线', '未报警', '26.8℃', '42%', '中', 'Ⅱ类', '45cm'],
  ['水位计-B03', '洋湖湿地西区', '在线', '未报警', '25.2℃', '45%', '中', 'Ⅱ类', '48cm'],
  ['土壤传感器-C02', '缓冲区北侧', '在线', '未报警', '27.5℃', '39%', '中高', 'Ⅱ类', '43cm'],
  ['水质监测浮标-D01', '核心保护区', '在线', '高温预警', '28.1℃', '38%', '中', 'Ⅲ类', '46cm'],
  ['综合气象站-A02', '缓冲区南侧', '离线', '离线告警', '--', '--', '--', '--', '--'],
  ['自动雨量站-E05', '洋湖湿地东区', '在线', '未报警', '26.5℃', '44%', '中', 'Ⅱ类', '44cm'],
  ['土壤墒情站-C05', '核心保护区', '在线', '未报警', '27.0℃', '41%', '中', 'Ⅱ类', '45cm'],
])

const deviceTableConfig = computed(() => ({
  header: deviceColumns,
  data: deviceRows.value,
  rowNum: 4,
  headerBGC: 'rgba(0, 132, 255, 0.35)',
  oddRowBGC: 'rgba(0, 132, 255, 0.08)',
  evenRowBGC: 'rgba(0, 132, 255, 0.04)',
  waitTime: 2500,
  headerHeight: 36,
  headerFontSize: 13,
  columnFontSize: 12,
  align: new Array(deviceColumns.length).fill('center') as ('left' | 'center' | 'right')[],
}))

// 地图弹窗信息
const mapTooltipInfo = ref({
  name: '湖南洋湖湿地保护区',
  items: [
    { label: '保护区级别', value: '国家级湿地公园' },
    { label: '所在位置', value: '湖南省长沙市岳麓区' },
    { label: '地理坐标', value: '112.93°E, 28.13°N' },
    { label: '监测站点', value: '12个' },
    { label: '实时综合指数', value: '92.6' },
  ],
})

const soilGaugeValue = computed(() => {
  return soilGradeData.value.reduce((sum, item) => sum + item.value, 0) / soilGradeData.value.length
})

onMounted(() => {
  updateTime()
  timer = setInterval(updateTime, 1000)
})

onUnmounted(() => {
  clearInterval(timer)
})
</script>

<template>
  <BigScreenContainer>
    <div class="nature-reserve-page w-full h-full flex flex-col overflow-hidden text-white">
      <!-- 顶部导航 -->
      <header class="page-header h-[88px] shrink-0 flex items-center justify-between px-6 relative">
        <div class="header-bg absolute inset-0" />

        <!-- 左侧导航 -->
        <nav class="flex items-center gap-3 relative z-10 flex-1">
          <button
            v-for="item in leftNavItems"
            :key="item"
            class="nav-tab px-6 py-2 text-sm font-medium transition-all"
            :class="{ 'nav-tab--active': activeNav === item }"
            @click="activeNav = item"
          >
            {{ item }}
          </button>
        </nav>

        <!-- 中间标题 -->
        <div class="title-area relative z-10 flex flex-col items-center justify-center">
          <div class="title-plate">
            <div class="title-plate__side title-plate__side--left">
              <div class="title-plate__line" />
              <div class="title-plate__dot" />
            </div>
            <h1 class="page-title">自然保护地管理平台</h1>
            <div class="title-plate__side title-plate__side--right">
              <div class="title-plate__dot" />
              <div class="title-plate__line" />
            </div>
          </div>
          <div class="title-glow" />
        </div>

        <!-- 右侧导航 -->
        <nav class="flex items-center justify-end gap-3 relative z-10 flex-1">
          <button
            v-for="item in rightNavItems"
            :key="item"
            class="nav-tab px-6 py-2 text-sm font-medium transition-all"
            :class="{ 'nav-tab--active': activeNav === item }"
            @click="activeNav = item"
          >
            {{ item }}
          </button>
        </nav>
      </header>

      <!-- 主体内容 -->
      <main class="flex-1 min-h-0 flex gap-4 px-4 pb-4">
        <!-- 左侧栏 -->
        <aside class="left-column w-[23%] h-full flex flex-col gap-4">
          <!-- 天气时间卡片 -->
          <div class="weather-card h-[16%] shrink-0 p-4 flex items-center gap-4">
            <div class="weather-icon">
              <AppIcon icon="ms:wb_sunny" :size="52" class="text-[#00d4ff]" />
            </div>
            <div class="flex-1 flex flex-col justify-center">
              <div class="flex items-baseline gap-3">
                <span class="text-[48px] font-bold leading-none text-[#00d4ff]">32°</span>
                <span class="text-[28px] font-mono text-white">{{ currentTime }}</span>
              </div>
              <div class="text-[12px] text-[#a8d8ff] mt-2">{{ currentDate }} PM2.5: 30</div>
            </div>
          </div>

          <!-- 气象指标监测 -->
          <DatavPanel title="气象指标监测" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="weather-metrics-grid h-full grid grid-cols-3 grid-rows-2 gap-3">
              <div
                v-for="item in weatherMetrics"
                :key="item.label"
                class="metric-item flex flex-col items-center justify-center p-2 rounded"
              >
                <AppIcon :icon="item.icon" :size="22" class="text-[#00d4ff] mb-1.5" />
                <span class="text-[12px] text-[#a8d8ff]">{{ item.label }}</span>
                <span class="text-[16px] font-bold text-white mt-1">{{ item.value }}</span>
              </div>
            </div>
          </DatavPanel>

          <!-- 实时监测 -->
          <DatavPanel title="实时监测" :border-box="DatavBorderBox" class="flex-[1.2] min-h-0">
            <RealtimeChart :data="realtimeMonths" :series-data="realtimeSeries" />
          </DatavPanel>
        </aside>

        <!-- 中间栏 -->
        <section class="center-column flex-1 h-full flex flex-col gap-4">
          <!-- 设备统计 -->
          <div class="stats-row h-[14%] shrink-0 grid grid-cols-3 gap-4">
            <div
              v-for="stat in deviceStats"
              :key="stat.label"
              class="stat-card flex items-center gap-5 px-6 py-4 rounded-lg"
            >
              <div
                class="stat-icon w-[64px] h-[64px] rounded-xl flex items-center justify-center"
                :style="{
                  backgroundColor: `${stat.color}15`,
                  border: `1px solid ${stat.color}40`,
                  boxShadow: `0 0 20px ${stat.color}30`,
                }"
              >
                <AppIcon :icon="stat.icon" :size="32" :style="{ color: stat.color }" />
              </div>
              <div>
                <div class="text-[14px] text-[#a8d8ff]">{{ stat.label }}({{ stat.unit }})</div>
                <div class="text-[34px] font-bold leading-none mt-1" :style="{ color: stat.color }">
                  <DatavCountTo :end-val="stat.value" :duration="2000" />
                </div>
              </div>
            </div>
          </div>

          <!-- 地图区域 -->
          <div class="map-area flex-1 min-h-0 relative rounded-lg overflow-hidden">
            <NatureChinaMap :data="chinaMapData" />

            <!-- 地图弹窗 -->
            <div class="map-tooltip absolute top-[35%] left-[55%] w-[220px] p-4 rounded-lg">
              <div class="flex items-center justify-between mb-3">
                <span class="text-[16px] font-bold text-[#00d4ff]">{{ mapTooltipInfo.name }}</span>
                <AppIcon icon="ms:close" :size="14" class="text-[#a8d8ff] cursor-pointer" />
              </div>
              <div
                v-for="(item, index) in mapTooltipInfo.items"
                :key="index"
                class="text-[12px] mb-1"
              >
                <span class="text-[#a8d8ff]">{{ item.label }}：</span>
                <span class="text-white">{{ item.value }}</span>
              </div>
            </div>

            <!-- 底部环境切换 -->
            <div class="env-tabs absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-3">
              <button
                v-for="tab in envTabs"
                :key="tab"
                class="env-tab px-8 py-2 text-[14px] font-medium rounded transition-all"
                :class="{ 'env-tab--active': activeEnvTab === tab }"
                @click="activeEnvTab = tab"
              >
                {{ tab }}
              </button>
            </div>
          </div>
        </section>

        <!-- 右侧栏 -->
        <aside class="right-column w-[23%] h-full flex flex-col gap-4">
          <!-- 水文土壤实况统计 -->
          <DatavPanel title="水文土壤实况统计" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="hydrology-grid h-full grid grid-cols-3 grid-rows-2 gap-3">
              <div
                v-for="item in hydrologyMetrics"
                :key="item.label"
                class="hydrology-item flex flex-col items-center justify-center p-2 rounded"
              >
                <AppIcon :icon="item.icon" :size="20" class="text-[#00d4ff] mb-1" />
                <span class="text-[11px] text-[#a8d8ff]">{{ item.label }}</span>
                <div class="flex items-baseline gap-0.5 mt-1">
                  <span class="text-[16px] font-bold text-white">{{ item.value }}</span>
                  <span class="text-[10px] text-[#a8d8ff]">{{ item.unit }}</span>
                </div>
              </div>
            </div>
          </DatavPanel>

          <!-- 土壤养分等级 -->
          <DatavPanel title="土壤养分等级" :border-box="DatavBorderBox" class="flex-[1.3] min-h-0">
            <div class="w-full h-full flex">
              <div class="w-[55%] h-full">
                <SoilGauge :value="Number(soilGaugeValue.toFixed(2))" />
              </div>
              <div class="w-[45%] h-full flex flex-col justify-center gap-2">
                <div
                  v-for="item in soilGradeData"
                  :key="item.label"
                  class="grade-item flex items-center justify-between text-[12px]"
                >
                  <div class="flex items-center gap-2">
                    <div class="w-2 h-2 rounded-full" :style="{ backgroundColor: item.color }" />
                    <span class="text-[#a8d8ff]">{{ item.label }}</span>
                  </div>
                  <span class="text-white font-medium">{{ item.value }}%</span>
                </div>
              </div>
            </div>
          </DatavPanel>

          <!-- 24小时水情变化 -->
          <DatavPanel title="24小时水情变化" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <WaterBarChart :data="waterData" :labels="waterLabels" />
          </DatavPanel>
        </aside>
      </main>

      <!-- 底部设备明细 -->
      <footer
        class="bottom-table h-[18%] shrink-0 mx-4 mb-4 rounded-lg overflow-hidden flex flex-col"
      >
        <div
          class="table-header h-[40px] shrink-0 flex items-center px-4 text-[14px] font-bold text-white"
        >
          <AppIcon icon="ms:table_chart" :size="16" class="text-[#00d4ff] mr-2" />
          监测设备明细
        </div>
        <div class="table-body flex-1 min-h-0 px-4 pb-3">
          <DatavScrollTable :config="deviceTableConfig" />
        </div>
      </footer>
    </div>
  </BigScreenContainer>
</template>

<style scoped>
.nature-reserve-page {
  background:
    radial-gradient(ellipse at 50% 0%, rgba(0, 100, 200, 0.25) 0%, transparent 60%),
    linear-gradient(180deg, #060f1f 0%, #0a182e 40%, #0d1f3a 100%);
}

.page-header {
  position: relative;
}

.header-bg {
  background: linear-gradient(
    180deg,
    rgba(6, 20, 45, 0.95) 0%,
    rgba(10, 30, 60, 0.8) 50%,
    rgba(10, 30, 60, 0.4) 100%
  );
  border-bottom: 1px solid rgba(0, 132, 255, 0.2);
}

.header-bg::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 60%;
  height: 2px;
  background: linear-gradient(90deg, transparent 0%, #00d4ff 50%, transparent 100%);
}

.nav-tab {
  color: #a8d8ff;
  background: linear-gradient(180deg, rgba(0, 132, 255, 0.15) 0%, rgba(0, 132, 255, 0.05) 100%);
  border: 1px solid rgba(0, 132, 255, 0.25);
  clip-path: polygon(8% 0, 100% 0, 92% 100%, 0 100%);
  position: relative;
}

.nav-tab::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(0, 212, 255, 0.15) 0%, transparent 100%);
  opacity: 0;
  transition: opacity 0.2s;
}

.nav-tab:hover {
  border-color: rgba(0, 212, 255, 0.5);
}

.nav-tab:hover::before {
  opacity: 1;
}

.nav-tab--active {
  color: #fff;
  background: linear-gradient(180deg, rgba(0, 132, 255, 0.6) 0%, rgba(0, 212, 255, 0.4) 100%);
  border-color: #00d4ff;
  box-shadow:
    inset 0 0 15px rgba(0, 212, 255, 0.3),
    0 0 15px rgba(0, 132, 255, 0.3);
  text-shadow: 0 0 10px rgba(0, 212, 255, 0.8);
}

.title-area {
  min-width: 520px;
}

.title-plate {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 10px 32px;
  background: linear-gradient(
    180deg,
    rgba(0, 132, 255, 0.25) 0%,
    rgba(0, 100, 200, 0.15) 50%,
    rgba(0, 80, 160, 0.25) 100%
  );
  border: 1px solid rgba(0, 212, 255, 0.5);
  border-radius: 4px;
  box-shadow:
    inset 0 0 20px rgba(0, 212, 255, 0.15),
    0 0 30px rgba(0, 132, 255, 0.3);
  position: relative;
}

.title-plate::before,
.title-plate::after {
  content: '';
  position: absolute;
  top: 50%;
  width: 12px;
  height: 12px;
  border: 2px solid #00d4ff;
  transform: translateY(-50%) rotate(45deg);
  background: rgba(0, 212, 255, 0.2);
  box-shadow: 0 0 10px rgba(0, 212, 255, 0.6);
}

.title-plate::before {
  left: -6px;
}

.title-plate::after {
  right: -6px;
}

.title-plate__side {
  display: flex;
  align-items: center;
  gap: 8px;
}

.title-plate__line {
  width: 60px;
  height: 2px;
  background: linear-gradient(90deg, transparent, #00d4ff);
}

.title-plate__side--right .title-plate__line {
  background: linear-gradient(270deg, transparent, #00d4ff);
}

.title-plate__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #00d4ff;
  box-shadow: 0 0 12px #00d4ff;
}

.page-title {
  font-size: 34px;
  font-weight: bold;
  letter-spacing: 6px;
  background: linear-gradient(180deg, #fff 0%, #c8ecff 40%, #00d4ff 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-shadow: 0 0 40px rgba(0, 212, 255, 0.5);
}

.title-glow {
  width: 60%;
  height: 2px;
  margin-top: 8px;
  background: radial-gradient(ellipse at center, rgba(0, 212, 255, 0.8) 0%, transparent 70%);
}

.weather-card {
  background: linear-gradient(135deg, rgba(0, 132, 255, 0.18) 0%, rgba(0, 132, 255, 0.06) 100%);
  border: 1px solid rgba(0, 212, 255, 0.3);
  border-radius: 8px;
  box-shadow: 0 0 25px rgba(0, 132, 255, 0.15);
}

:deep(.datav-panel) {
  background: linear-gradient(180deg, rgba(0, 132, 255, 0.1) 0%, rgba(0, 132, 255, 0.03) 100%);
  border: 1px solid rgba(0, 132, 255, 0.25);
  box-shadow: 0 0 20px rgba(0, 132, 255, 0.08);
}

:deep(.datav-panel__title) {
  position: relative;
  padding-left: 16px;
  font-size: 16px;
  font-weight: bold;
  color: #fff;
  text-shadow: 0 0 10px rgba(0, 212, 255, 0.5);
}

:deep(.datav-panel__title::before) {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 16px;
  background: linear-gradient(180deg, #00d4ff, #0084ff);
  border-radius: 2px;
  box-shadow: 0 0 8px rgba(0, 212, 255, 0.6);
}

:deep(.datav-panel__title::after) {
  content: '';
  position: absolute;
  bottom: -8px;
  left: 0;
  width: 80px;
  height: 2px;
  background: linear-gradient(90deg, #00d4ff, transparent);
}

.metric-item {
  background: rgba(0, 132, 255, 0.1);
  border: 1px solid rgba(0, 132, 255, 0.2);
  transition: color 0.2s, background-color 0.2s, border-color 0.2s, box-shadow 0.2s, transform 0.2s, opacity 0.2s;
}

.metric-item:hover {
  background: rgba(0, 132, 255, 0.18);
  border-color: rgba(0, 212, 255, 0.4);
  box-shadow: 0 0 12px rgba(0, 132, 255, 0.2);
}

.stat-card {
  background: linear-gradient(135deg, rgba(0, 132, 255, 0.15) 0%, rgba(0, 132, 255, 0.05) 100%);
  border: 1px solid rgba(0, 132, 255, 0.25);
  box-shadow: 0 0 20px rgba(0, 132, 255, 0.1);
  transition: color 0.2s, background-color 0.2s, border-color 0.2s, box-shadow 0.2s, transform 0.2s, opacity 0.2s;
}

.stat-card:hover {
  border-color: rgba(0, 212, 255, 0.4);
  box-shadow: 0 0 25px rgba(0, 132, 255, 0.2);
}

.stat-icon {
  box-shadow: 0 0 18px rgba(0, 132, 255, 0.25);
}

.map-area {
  background: linear-gradient(180deg, rgba(0, 132, 255, 0.08) 0%, rgba(0, 132, 255, 0.02) 100%);
  border: 1px solid rgba(0, 132, 255, 0.25);
  box-shadow: inset 0 0 40px rgba(0, 132, 255, 0.05);
}

.map-tooltip {
  background: rgba(8, 18, 40, 0.95);
  border: 1px solid rgba(0, 212, 255, 0.6);
  box-shadow: 0 0 25px rgba(0, 132, 255, 0.4);
  backdrop-filter: blur(4px);
}

.env-tab {
  color: #a8d8ff;
  background: rgba(0, 132, 255, 0.15);
  border: 1px solid rgba(0, 132, 255, 0.3);
}

.env-tab:hover {
  background: rgba(0, 132, 255, 0.3);
}

.env-tab--active {
  color: #fff;
  background: linear-gradient(90deg, #0084ff, #00d4ff);
  border-color: #00d4ff;
  box-shadow: 0 0 15px rgba(0, 212, 255, 0.4);
}

.hydrology-item {
  background: rgba(0, 132, 255, 0.1);
  border: 1px solid rgba(0, 132, 255, 0.2);
  transition: color 0.2s, background-color 0.2s, border-color 0.2s, box-shadow 0.2s, transform 0.2s, opacity 0.2s;
}

.hydrology-item:hover {
  background: rgba(0, 132, 255, 0.18);
  border-color: rgba(0, 212, 255, 0.35);
}

.grade-item {
  padding: 5px 10px;
  background: rgba(0, 132, 255, 0.08);
  border-radius: 4px;
  border: 1px solid rgba(0, 132, 255, 0.1);
}

.bottom-table {
  background: linear-gradient(180deg, rgba(0, 132, 255, 0.12) 0%, rgba(0, 132, 255, 0.04) 100%);
  border: 1px solid rgba(0, 132, 255, 0.25);
  box-shadow: 0 0 20px rgba(0, 132, 255, 0.08);
}

.table-header {
  background: linear-gradient(90deg, rgba(0, 132, 255, 0.35), rgba(0, 132, 255, 0.15));
  border-bottom: 1px solid rgba(0, 212, 255, 0.3);
}

.table-body thead {
  background: rgba(0, 132, 255, 0.2);
}

.table-row {
  border-bottom: 1px solid rgba(0, 132, 255, 0.1);
}

.table-row:hover {
  background: rgba(0, 132, 255, 0.15);
}

.table-row:nth-child(even) {
  background: rgba(0, 132, 255, 0.06);
}
</style>
