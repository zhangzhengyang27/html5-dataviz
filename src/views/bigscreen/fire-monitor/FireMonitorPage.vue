<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import BigScreenContainer from '../components/BigScreenContainer.vue'
import BigScreenHeader from '../components/BigScreenHeader.vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import DatavCountTo from '@/components/datav/DatavCountTo.vue'
import DatavScrollTable from '@/components/datav/DatavScrollTable.vue'
import DatavChartFrame from '@/components/datav/DatavChartFrame.vue'
import AlarmBarChart from './components/AlarmBarChart.vue'
import AlarmPieChart from './components/AlarmPieChart.vue'
import AlarmLineChart from './components/AlarmLineChart.vue'
import WaterAlarmChart from './components/WaterAlarmChart.vue'
import GasAlarmChart from './components/GasAlarmChart.vue'
import FireMapChart from './components/FireMapChart.vue'

defineOptions({ name: 'FireMonitorPage' })
// 当前时间
const currentTime = ref('')
let timer: number | null = null

function updateTime() {
  const now = new Date()
  currentTime.value = now.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

// 消防主机统计数据
const fireHostStats = ref([
  { label: '本月报警数量', value: 1824 },
  { label: '上月报警数量', value: 1920 },
  { label: '环比增长', value: 5, suffix: '%' },
])

const fireHostDetail = ref([
  { label: '主机(20001)', value: 824 },
  { label: '主机(20003)', value: 710 },
  { label: '主机(20002)', value: 200 },
])

// 顶部统计数字
const topStats = ref([
  { value: 6069, label: '联网单位数量' },
  { value: 410, label: '联网消防主机数量' },
  { value: 81189, label: '总点位数量' },
  { value: 39410, label: '总报警数量' },
])

// 最新报警数据
// 这是模板演示数据，不接真实消防主机；时间按加载时刻倒推生成，避免打开就看到 2019 年的占位记录。
// 接入真实 API 时，用接口返回的 occurredAt 替换 formatAlarmTime 的结果，不要保留这组假单位名。
function formatAlarmTime(timestamp: number) {
  const d = new Date(timestamp)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

const alarmSeed = [
  ['大连市XX医院', '一楼 - 吸烟'],
  ['大连市XX集团', '二楼 - 误报'],
  ['开发区医院', '三楼 - 粉尘'],
  ['时代广场', '四楼 - 误报'],
  ['海昌物业', '四楼 - 误报'],
  ['海昌物业', '四楼 - 误报'],
]
const alarmOffsetsMinutes = [3, 9, 16, 24, 35, 47]
const alarmData = ref(
  alarmSeed.map(([unit, info], index) => [
    unit,
    info,
    formatAlarmTime(Date.now() - alarmOffsetsMinutes[index] * 60_000),
  ])
)

const alarmTableConfig = ref({
  header: ['单位名称', '报警信息', '时间'],
  data: alarmData.value,
  rowNum: 4,
  headerBGC: '#02a6b5',
  oddRowBGC: 'rgba(2,166,181,0.1)',
  evenRowBGC: 'rgba(2,166,181,0.05)',
  waitTime: 3000,
  headerHeight: 32,
  columnWidth: [120, 140, 160],
  align: ['left', 'left', 'left'] as Array<'left' | 'center' | 'right'>,
})

// 红外报警数据
const infraredStats = ref({
  currentMonth: 809,
  lastMonth: 109,
})

onMounted(() => {
  updateTime()
  timer = window.setInterval(updateTime, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <BigScreenContainer>
    <div
      class="w-full h-full flex flex-col relative overflow-hidden"
      style="
        background: #000d4a url('/bigscreen-assets/fire-monitor/bg.jpg') center top;
        background-size: cover;
      "
    >
      <!-- 顶部标题 -->
      <BigScreenHeader title="翼兴消防监控" />

      <!-- 当前时间与演示数据标识 -->
      <div
        class="absolute top-5 right-6 z-10 flex items-center gap-3 text-[#00d4ff] text-sm font-mono tracking-wider"
      >
        <span
          class="rounded-sm border border-white/15 bg-white/5 px-2 py-0.5 font-sans text-[11px] text-white/45 tracking-normal"
        >
          演示数据
        </span>
        <span>{{ currentTime }}</span>
      </div>

      <!-- 主体内容区域 -->
      <main class="flex-1 min-h-0 px-6 pb-4 flex gap-4">
        <!-- 左侧面板 -->
        <div class="w-[30%] flex flex-col gap-3">
          <!-- 消防主机报警 -->
          <DatavPanel title="消防主机报警" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="h-full flex flex-col">
              <!-- 统计数据 -->
              <div class="grid grid-cols-3 gap-2 py-3 border-b border-white/10">
                <div
                  v-for="(stat, index) in fireHostStats"
                  :key="index"
                  class="flex flex-col items-center justify-center relative"
                >
                  <div class="text-2xl font-bold text-[#c5ccff]">
                    <DatavCountTo
                      :end-val="stat.value"
                      :duration="2000"
                      :suffix="stat.suffix || ''"
                    />
                  </div>
                  <div class="text-white/50 text-sm mt-1">{{ stat.label }}</div>
                  <!-- 分隔线 -->
                  <div v-if="index < 2" class="absolute right-0 top-1/4 h-1/2 w-px bg-white/10" />
                </div>
              </div>
              <!-- 主机详情 -->
              <div class="grid grid-cols-3 gap-2 py-3 border-b border-white/10">
                <div
                  v-for="(stat, index) in fireHostDetail"
                  :key="index"
                  class="flex flex-col items-center justify-center relative"
                >
                  <div class="text-2xl font-bold text-[#ffeb7b]">
                    <DatavCountTo :end-val="stat.value" :duration="2000" />
                  </div>
                  <div class="text-white/50 text-sm mt-1">{{ stat.label }}</div>
                  <div v-if="index < 2" class="absolute right-0 top-1/4 h-1/2 w-px bg-white/10" />
                </div>
              </div>
              <!-- 误报种类图表 -->
              <div class="flex-1 min-h-0 flex flex-col mt-2">
                <div class="flex items-center justify-center gap-2 my-2">
                  <span class="w-1/4 h-px bg-[#02a6b5]/30" />
                  <span
                    class="border border-[rgba(25,186,139,0.17)] px-4 py-0.5 text-[#49bcf7] text-sm tracking-wider"
                    style="background: rgba(255, 255, 255, 0.05)"
                  >
                    误报种类
                  </span>
                  <span class="w-1/4 h-px bg-[#02a6b5]/30" />
                </div>
                <div class="flex-1 min-h-0">
                  <AlarmBarChart />
                </div>
              </div>
            </div>
          </DatavPanel>

          <!-- 无线烟感报警 -->
          <DatavPanel title="无线烟感报警" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="h-full flex flex-col">
              <div class="h-[40%] min-h-0">
                <div class="h-full">
                  <AlarmPieChart />
                </div>
              </div>
              <div class="flex-1 min-h-0 flex flex-col">
                <div class="flex items-center justify-center gap-2 my-2">
                  <span class="w-1/4 h-px bg-[#02a6b5]/30" />
                  <span
                    class="border border-[rgba(25,186,139,0.17)] px-4 py-0.5 text-[#49bcf7] text-sm tracking-wider"
                    style="background: rgba(255, 255, 255, 0.05)"
                  >
                    误报种类
                  </span>
                  <span class="w-1/4 h-px bg-[#02a6b5]/30" />
                </div>
                <div class="flex-1 min-h-0">
                  <AlarmLineChart />
                </div>
              </div>
            </div>
          </DatavPanel>
        </div>

        <!-- 中间面板 -->
        <div class="flex-1 flex flex-col gap-3">
          <!-- 顶部统计数字 -->
          <div class="grid grid-cols-4 gap-4">
            <div v-for="(stat, index) in topStats" :key="index" class="stat-card">
              <div class="text-[28px] font-bold text-[#00d4ff] font-mono stat-value">
                <DatavCountTo :end-val="stat.value" :duration="2000" />
              </div>
              <div class="text-[#c3cbde] text-[13px] mt-1">{{ stat.label }}</div>
            </div>
          </div>

          <!-- 地图区域 -->
          <div class="flex-1 min-h-0 relative">
            <!-- 地图背景装饰 -->
            <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
              <img
                src="/bigscreen-assets/fire-monitor/lbx.png"
                class="w-[400px] animate-spin"
                style="animation-duration: 15s"
                alt=""
              />
            </div>
            <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
              <img
                src="/bigscreen-assets/fire-monitor/jt.png"
                class="w-[370px] opacity-20"
                style="animation: spin-reverse 10s linear infinite"
                alt=""
              />
            </div>
            <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
              <img src="/bigscreen-assets/fire-monitor/map.png" class="w-[320px]" alt="" />
            </div>
            <!-- ECharts 地图 -->
            <div class="relative z-10 w-full h-full">
              <FireMapChart />
            </div>
          </div>

          <!-- 电报警 -->
          <DatavPanel title="电报警" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="h-full">
              <AlarmBarChart />
            </div>
          </DatavPanel>
        </div>

        <!-- 右侧面板 -->
        <!--
          这里必须用 grid 行轨道，而不是三个 flex-1 子项：
          红外报警是固定内容，燃气/水报警是弹性图表；flex 会把两个图表压到 0 高，
          ECharts 初始化时拿到 0×0 容器，最终静默空白。minmax(200px,1fr) 保证图表有最小画布。
        -->
        <div class="w-[30%] grid grid-rows-[minmax(200px,1fr)_auto_minmax(200px,1fr)] gap-3">
          <!-- 燃气报警 -->
          <DatavPanel title="燃气报警" :border-box="DatavBorderBox" class="min-h-0">
            <div class="h-full flex flex-col">
              <div class="h-[45%] min-h-0">
                <DatavChartFrame min-height="80px" loading-text="燃气趋势加载中">
                  <GasAlarmChart />
                </DatavChartFrame>
              </div>
              <div class="flex-1 min-h-0 flex flex-col">
                <div class="flex items-center justify-center gap-2 my-2">
                  <span class="w-1/4 h-px bg-[#02a6b5]/30" />
                  <span
                    class="border border-[rgba(25,186,139,0.17)] px-4 py-0.5 text-[#49bcf7] text-sm tracking-wider"
                    style="background: rgba(255, 255, 255, 0.05)"
                  >
                    最新报警
                  </span>
                  <span class="w-1/4 h-px bg-[#02a6b5]/30" />
                </div>
                <div class="flex-1 min-h-0 overflow-hidden">
                  <DatavScrollTable :config="alarmTableConfig" />
                </div>
              </div>
            </div>
          </DatavPanel>

          <!-- 红外报警 -->
          <DatavPanel title="红外报警" :border-box="DatavBorderBox" class="shrink-0">
            <div class="h-full flex flex-col justify-center gap-3">
              <!-- 动画线条 -->
              <div class="w-[80%] mx-auto h-2 flex items-center">
                <div class="relative w-[90%] h-2">
                  <div
                    class="absolute left-0 top-0 h-full rounded-full"
                    style="
                      width: 4.5rem;
                      background-color: #ff0000;
                      animation: first-line 4s ease-in-out infinite alternate;
                    "
                  />
                  <div
                    class="absolute left-0 bottom-0 h-full rounded-full"
                    style="
                      width: calc(80% - 10px);
                      background-color: #b22222;
                      animation: second-line 4s ease-in-out infinite alternate;
                    "
                  />
                </div>
              </div>
              <!-- 统计数字 -->
              <div class="flex justify-center gap-8">
                <div>
                  <span class="text-white/50 text-sm">本月报警数量：</span>
                  <span class="text-[#dc143c] text-lg font-bold">
                    <DatavCountTo :end-val="infraredStats.currentMonth" :duration="2000" />
                  </span>
                </div>
                <div>
                  <span class="text-white/50 text-sm">上月报警数量：</span>
                  <span class="text-[#ffeb7b] text-lg font-bold">
                    <DatavCountTo :end-val="infraredStats.lastMonth" :duration="2000" />
                  </span>
                </div>
              </div>
            </div>
          </DatavPanel>

          <!-- 水报警 -->
          <DatavPanel title="水报警" :border-box="DatavBorderBox" class="min-h-0">
            <DatavChartFrame min-height="120px" loading-text="水报警趋势加载中">
              <WaterAlarmChart />
            </DatavChartFrame>
          </DatavPanel>
        </div>
      </main>
    </div>
  </BigScreenContainer>
</template>

<style scoped>
@keyframes spin-reverse {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(-360deg);
  }
}

@keyframes first-line {
  70% {
    width: calc(80% - 10px);
  }
  100% {
    background-color: #ff0000;
  }
}

@keyframes second-line {
  70% {
    width: calc(80% - 10px);
  }
  100% {
    background-color: #b22222;
  }
}

/* 统计卡片 */
.stat-card {
  padding: 12px 16px;
  background: linear-gradient(135deg, rgba(15, 23, 50, 0.85) 0%, rgba(10, 18, 40, 0.9) 100%);
  border: 1px solid rgba(37, 125, 255, 0.2);
  border-radius: 8px;
  box-shadow: inset 0 0 20px rgba(37, 125, 255, 0.05);
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
  text-align: center;
}

.stat-card:hover {
  border-color: rgba(0, 212, 255, 0.4);
  box-shadow:
    inset 0 0 20px rgba(0, 212, 255, 0.1),
    0 0 15px rgba(0, 212, 255, 0.1);
  transform: translateY(-2px);
}

.stat-value {
  text-shadow: 0 0 12px rgba(0, 212, 255, 0.5);
}
</style>
