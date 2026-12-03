<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import BigScreenContainer from '../components/BigScreenContainer.vue'
import BigScreenHeader from '../components/BigScreenHeader.vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'

defineOptions({ name: 'SmartCenterStatsPage' })
// 顶部指标
const topIndicators = ref([
  { label: 'VLR 登记用户数', value: '174.6069' },
  { label: 'HLR 登记用户数', value: '168.2341' },
  { label: 'MSC 用户数', value: '156.8923' },
  { label: 'SGSN 用户数', value: '142.5678' },
  { label: 'GGSN 用户数', value: '138.9012' },
  { label: '总用户数', value: '780.2023' },
])

// 子菜单
const submenuItems = ref([
  { number: '68', label: '无线专业', active: false, count: 128 },
  { number: '69', label: '交换专业', active: true, count: 96 },
  { number: '70', label: '数据专业', active: false, count: 74 },
  { number: '71', label: '传输专业', active: false, count: 53 },
])

function setActiveMenu(index: number) {
  submenuItems.value.forEach((item, i) => {
    item.active = i === index
  })
}

// 告警列表
const alarmList = ref([
  { level: 'critical', msg: 'MSC-03 VLR 容量超阈值 92%', time: '22:15:30' },
  { level: 'warning', msg: 'BSC-12 A口链路拥塞率升高', time: '21:48:12' },
  { level: 'critical', msg: 'SGSN-05 附着成功率下降至 85%', time: '21:32:07' },
  { level: 'info', msg: 'HLR-01 数据同步完成', time: '21:10:45' },
  { level: 'warning', msg: 'RNC-07 切换成功率低于门限', time: '20:55:23' },
  { level: 'info', msg: 'GGSN-02 流量统计已上报', time: '20:30:00' },
])

// VLR 数据
const vlrData = ref([
  {
    label: '上月平均值',
    value: '448875',
    bars: Array(24)
      .fill('gray')
      .map((_, i) => (i === 12 ? 'red' : 'gray')),
  },
  {
    label: '昨日语音网络接通率',
    value: '448875',
    bars: Array(24)
      .fill('yellow')
      .map((_, i) => (i >= 14 ? 'red' : 'yellow')),
  },
  {
    label: '今日语音网络接通率',
    value: '448875',
    bars: Array(24)
      .fill('gray')
      .map((_, i) => (i >= 13 && i <= 17 ? 'red' : 'gray')),
  },
])

// A 口数据
const aPortData = ref([
  {
    label: '上月平均值',
    value: '448875',
    bars: Array(24)
      .fill('gray')
      .map((_, i) => (i === 12 ? 'red' : 'gray')),
  },
  {
    label: '昨日语音网络接通率',
    value: '448875',
    bars: Array(24)
      .fill('yellow')
      .map((_, i) => (i >= 14 ? 'red' : 'yellow')),
  },
  {
    label: '今日语音网络接通率',
    value: '448875',
    bars: Array(24)
      .fill('gray')
      .map((_, i) => (i >= 13 && i <= 17 ? 'red' : 'gray')),
  },
])

// ECharts 图表
const vlrChartRef = ref<HTMLElement>()
const aPortChartRef = ref<HTMLElement>()
let vlrChart: echarts.ECharts | null = null
let aPortChart: echarts.ECharts | null = null

function initVlrChart() {
  if (!vlrChartRef.value) return
  vlrChart = echarts.init(vlrChartRef.value)
  const hours = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`)
  vlrChart.setOption({
    grid: { top: 30, right: 15, bottom: 25, left: 45 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(10,18,40,0.9)',
      borderColor: '#257dff',
      textStyle: { color: '#fff', fontSize: 11 },
    },
    legend: {
      data: ['今日', '昨日'],
      textStyle: { color: '#c3cbde', fontSize: 10 },
      top: 0,
      right: 0,
    },
    xAxis: {
      type: 'category',
      data: hours,
      axisLabel: { color: '#c3cbde', fontSize: 9, interval: 3 },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#c3cbde', fontSize: 9 },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
    },
    series: [
      {
        name: '今日',
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: { color: '#00d4ff', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(0,212,255,0.25)' },
            { offset: 1, color: 'rgba(0,212,255,0)' },
          ]),
        },
        data: [
          320, 280, 250, 220, 200, 210, 280, 380, 450, 480, 460, 440, 420, 430, 450, 470, 460, 440,
          400, 380, 360, 340, 330, 310,
        ],
      },
      {
        name: '昨日',
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: { color: '#7b2fff', width: 2, type: 'dashed' },
        data: [
          310, 290, 260, 230, 210, 220, 300, 400, 460, 490, 470, 450, 430, 440, 460, 480, 470, 450,
          410, 390, 370, 350, 340, 320,
        ],
      },
    ],
  })
}

function initAPortChart() {
  if (!aPortChartRef.value) return
  aPortChart = echarts.init(aPortChartRef.value)
  const categories = [
    'MSC-01',
    'MSC-02',
    'MSC-03',
    'MSC-04',
    'MSC-05',
    'MSC-06',
    'MSC-07',
    'MSC-08',
  ]
  aPortChart.setOption({
    grid: { top: 30, right: 15, bottom: 25, left: 45 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(10,18,40,0.9)',
      borderColor: '#257dff',
      textStyle: { color: '#fff', fontSize: 11 },
    },
    legend: {
      data: ['话务量', '接通率'],
      textStyle: { color: '#c3cbde', fontSize: 10 },
      top: 0,
      right: 0,
    },
    xAxis: {
      type: 'category',
      data: categories,
      axisLabel: { color: '#c3cbde', fontSize: 9 },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
    },
    yAxis: [
      {
        type: 'value',
        name: 'Erl',
        nameTextStyle: { color: '#c3cbde', fontSize: 9 },
        axisLabel: { color: '#c3cbde', fontSize: 9 },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
      },
      {
        type: 'value',
        name: '%',
        nameTextStyle: { color: '#c3cbde', fontSize: 9 },
        axisLabel: { color: '#c3cbde', fontSize: 9, formatter: '{value}%' },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        max: 100,
      },
    ],
    series: [
      {
        name: '话务量',
        type: 'bar',
        barWidth: '40%',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#00d4ff' },
            { offset: 1, color: '#257dff' },
          ]),
          borderRadius: [3, 3, 0, 0],
        },
        data: [320, 280, 450, 380, 290, 410, 350, 300],
      },
      {
        name: '接通率',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { color: '#50e3c2', width: 2 },
        itemStyle: { color: '#50e3c2' },
        data: [92, 88, 76, 85, 91, 82, 89, 94],
      },
    ],
  })
}

function handleResize() {
  vlrChart?.resize()
  aPortChart?.resize()
}

onMounted(() => {
  nextTick(() => {
    initVlrChart()
    initAPortChart()
  })
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  vlrChart?.dispose()
  aPortChart?.dispose()
})
</script>

<template>
  <BigScreenContainer>
    <div class="w-full h-full flex flex-col">
      <!-- 顶部标题 -->
      <BigScreenHeader title="大数据智慧能力 - 网络能力" />

      <!-- 主体内容 -->
      <main class="flex-1 min-h-0 px-5 pb-5 flex gap-4">
        <!-- 左侧 70% -->
        <div class="w-[70%] flex flex-col gap-4">
          <!-- 顶部指标卡片 -->
          <div class="flex gap-4 shrink-0">
            <div v-for="(item, index) in topIndicators" :key="index" class="flex-1 indicator-card">
              <div class="indicator-card__icon">
                <span class="text-lg">📊</span>
              </div>
              <div class="flex-1 min-w-0">
                <h3 class="text-[12px] text-[#c3cbde] mb-1 truncate">{{ item.label }}</h3>
                <p class="text-[20px] font-bold text-[#00d4ff] font-mono indicator-value">
                  {{ item.value }}
                </p>
              </div>
            </div>
          </div>

          <!-- 中间图表区域 -->
          <div class="flex-1 min-h-0 flex gap-4">
            <!-- 左侧详情 -->
            <div class="w-[50%]">
              <DatavPanel title="VLR 登录用户数" :border-box="DatavBorderBox" class="h-full">
                <div class="h-full flex flex-col gap-3">
                  <!-- 进度条区域 -->
                  <div class="shrink-0 flex flex-col gap-2">
                    <div v-for="(item, index) in vlrData" :key="index" class="vlr-item">
                      <div class="flex items-center justify-between mb-1.5">
                        <span class="text-[12px] text-[#c3cbde]">{{ item.label }}</span>
                        <span class="text-[14px] font-bold text-white font-mono">{{
                          item.value
                        }}</span>
                      </div>
                      <div class="flex gap-[2px]">
                        <div
                          v-for="(bar, barIndex) in item.bars"
                          :key="barIndex"
                          class="flex-1 h-[7px] rounded-sm bar-indicator"
                          :class="{
                            'bar-indicator--yellow': bar === 'yellow',
                            'bar-indicator--red': bar === 'red',
                            'bar-indicator--gray': bar === 'gray',
                          }"
                        />
                      </div>
                    </div>
                  </div>
                  <!-- 趋势图 -->
                  <div class="flex-1 min-h-0">
                    <div ref="vlrChartRef" class="w-full h-full" />
                  </div>
                </div>
              </DatavPanel>
            </div>

            <!-- 右侧详情 -->
            <div class="w-[50%]">
              <DatavPanel title="A 口话务量" :border-box="DatavBorderBox" class="h-full">
                <div class="h-full flex flex-col gap-3">
                  <!-- 进度条区域 -->
                  <div class="shrink-0 flex flex-col gap-2">
                    <div v-for="(item, index) in aPortData" :key="index" class="vlr-item">
                      <div class="flex items-center justify-between mb-1.5">
                        <span class="text-[12px] text-[#c3cbde]">{{ item.label }}</span>
                        <span class="text-[14px] font-bold text-white font-mono">{{
                          item.value
                        }}</span>
                      </div>
                      <div class="flex gap-[2px]">
                        <div
                          v-for="(bar, barIndex) in item.bars"
                          :key="barIndex"
                          class="flex-1 h-[7px] rounded-sm bar-indicator"
                          :class="{
                            'bar-indicator--yellow': bar === 'yellow',
                            'bar-indicator--red': bar === 'red',
                            'bar-indicator--gray': bar === 'gray',
                          }"
                        />
                      </div>
                    </div>
                  </div>
                  <!-- 柱状图 -->
                  <div class="flex-1 min-h-0">
                    <div ref="aPortChartRef" class="w-full h-full" />
                  </div>
                </div>
              </DatavPanel>
            </div>
          </div>

          <!-- 底部时间轴 -->
          <div class="shrink-0">
            <DatavPanel title="时间轴" :border-box="DatavBorderBox" class="h-[72px]">
              <div class="h-full flex items-center justify-center">
                <div class="timeline-container">
                  <div class="timeline-line" />
                  <div
                    v-for="hour in 24"
                    :key="hour"
                    class="timeline-point"
                    :class="{ 'timeline-point--active': hour === 8 }"
                  >
                    <div class="timeline-dot" />
                    <span class="timeline-label">{{ String(hour - 1).padStart(2, '0') }}:00</span>
                  </div>
                </div>
              </div>
            </DatavPanel>
          </div>
        </div>

        <!-- 右侧 30% -->
        <div class="w-[30%] flex flex-col gap-4">
          <!-- 语音网络接通率 -->
          <div class="flex-[3] min-h-0">
            <DatavPanel title="语音网络接通率" :border-box="DatavBorderBox" class="h-full">
              <div class="h-full flex flex-col items-center justify-center gap-4">
                <!-- 环形进度 -->
                <div class="relative w-[150px] h-[150px]">
                  <svg class="w-full h-full transform -rotate-90">
                    <circle
                      cx="75"
                      cy="75"
                      r="65"
                      stroke="rgba(255,255,255,0.1)"
                      stroke-width="8"
                      fill="none"
                    />
                    <circle
                      cx="75"
                      cy="75"
                      r="65"
                      stroke="url(#gradient)"
                      stroke-width="8"
                      fill="none"
                      stroke-dasharray="408"
                      stroke-dashoffset="106"
                      stroke-linecap="round"
                      class="transition-all duration-1000"
                    />
                    <defs>
                      <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#00d4ff" />
                        <stop offset="100%" stop-color="#257dff" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div class="absolute inset-0 flex flex-col items-center justify-center">
                    <span class="text-[28px] font-bold text-[#00d4ff] font-mono">74.1%</span>
                    <span class="text-[11px] text-[#c3cbde] mt-1">今日接通率</span>
                  </div>
                </div>

                <!-- 数据列表 -->
                <div class="w-full space-y-2">
                  <div class="stat-row">
                    <span class="text-[12px] text-[#c3cbde]">上月平均值</span>
                    <span class="text-[14px] font-bold text-white font-mono">76.525%</span>
                  </div>
                  <div class="stat-row">
                    <span class="text-[12px] text-[#c3cbde]">昨日接通率</span>
                    <span class="text-[14px] font-bold text-[#ffbc00] font-mono">74.113%</span>
                  </div>
                  <div class="stat-row">
                    <span class="text-[12px] text-[#c3cbde]">今日接通率</span>
                    <span class="text-[14px] font-bold text-[#ff3114] font-mono">68.113%</span>
                  </div>
                </div>
              </div>
            </DatavPanel>
          </div>

          <!-- 告警信息 -->
          <div class="flex-[2] min-h-0">
            <DatavPanel title="实时告警" :border-box="DatavBorderBox" class="h-full">
              <div class="h-full flex flex-col gap-2 overflow-hidden">
                <div
                  v-for="(alarm, idx) in alarmList"
                  :key="idx"
                  class="alarm-item"
                  :class="`alarm-item--${alarm.level}`"
                >
                  <span class="alarm-dot" :class="`alarm-dot--${alarm.level}`" />
                  <div class="flex-1 min-w-0">
                    <p class="text-[12px] text-white truncate">{{ alarm.msg }}</p>
                    <p class="text-[10px] text-[#8892a4] mt-0.5">{{ alarm.time }}</p>
                  </div>
                  <span
                    class="text-[10px] px-1.5 py-0.5 rounded"
                    :class="`alarm-tag--${alarm.level}`"
                  >
                    {{
                      alarm.level === 'critical'
                        ? '严重'
                        : alarm.level === 'warning'
                          ? '警告'
                          : '提示'
                    }}
                  </span>
                </div>
              </div>
            </DatavPanel>
          </div>

          <!-- 专业分类 -->
          <div class="shrink-0">
            <DatavPanel title="专业分类" :border-box="DatavBorderBox">
              <div class="flex flex-col gap-2">
                <button
                  v-for="(item, index) in submenuItems"
                  :key="index"
                  class="submenu-item"
                  :class="{ 'submenu-item--active': item.active }"
                  @click="setActiveMenu(index)"
                >
                  <span class="submenu-number">{{ item.number }}</span>
                  <span class="submenu-label">{{ item.label }}</span>
                  <span class="submenu-count">{{ item.count }}</span>
                </button>
              </div>
            </DatavPanel>
          </div>
        </div>
      </main>
    </div>
  </BigScreenContainer>
</template>

<style scoped>
/* 指标卡片 */
.indicator-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: linear-gradient(135deg, rgba(15, 23, 50, 0.85) 0%, rgba(10, 18, 40, 0.9) 100%);
  border: 1px solid rgba(37, 125, 255, 0.2);
  border-radius: 8px;
  box-shadow: inset 0 0 20px rgba(37, 125, 255, 0.05);
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.indicator-card:hover {
  border-color: rgba(0, 212, 255, 0.4);
  box-shadow:
    inset 0 0 20px rgba(0, 212, 255, 0.1),
    0 0 15px rgba(0, 212, 255, 0.1);
  transform: translateY(-2px);
}

.indicator-card__icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.indicator-value {
  text-shadow: 0 0 12px rgba(0, 212, 255, 0.5);
}

/* VLR 项目 */
.vlr-item {
  padding: 10px 12px;
  background: linear-gradient(135deg, rgba(37, 125, 255, 0.05) 0%, rgba(0, 212, 255, 0.02) 100%);
  border-radius: 8px;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.vlr-item:hover {
  background: linear-gradient(135deg, rgba(37, 125, 255, 0.1) 0%, rgba(0, 212, 255, 0.05) 100%);
}

/* 条形指示器 */
.bar-indicator {
  transition: width 0.3s ease, background-color 0.3s ease;
}

.bar-indicator--yellow {
  background: linear-gradient(180deg, #ffbc00 0%, #ff9500 100%);
  box-shadow: 0 0 6px rgba(255, 188, 0, 0.5);
}

.bar-indicator--red {
  background: linear-gradient(180deg, #ff3114 0%, #cc0000 100%);
  box-shadow: 0 0 6px rgba(255, 49, 20, 0.5);
}

.bar-indicator--gray {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.3) 0%, rgba(255, 255, 255, 0.1) 100%);
}

/* 时间轴 */
.timeline-container {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  padding: 0 20px;
}

.timeline-line {
  position: absolute;
  left: 20px;
  right: 20px;
  height: 2px;
  background: linear-gradient(90deg, #257dff 0%, #00d4ff 100%);
  box-shadow: 0 0 8px rgba(37, 125, 255, 0.5);
}

.timeline-point {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.timeline-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  border: 2px solid #257dff;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.timeline-point--active .timeline-dot {
  background: #00d4ff;
  box-shadow: 0 0 12px #00d4ff;
  transform: scale(1.3);
}

.timeline-label {
  font-size: 10px;
  color: #c3cbde;
  font-family: monospace;
}

.timeline-point--active .timeline-label {
  color: #00d4ff;
  font-weight: bold;
}

/* 统计行 */
.stat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 12px;
  background: linear-gradient(135deg, rgba(37, 125, 255, 0.05) 0%, rgba(0, 212, 255, 0.02) 100%);
  border-radius: 6px;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.stat-row:hover {
  background: linear-gradient(135deg, rgba(37, 125, 255, 0.1) 0%, rgba(0, 212, 255, 0.05) 100%);
}

/* 告警列表 */
.alarm-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(15, 23, 50, 0.6);
  border: 1px solid rgba(37, 125, 255, 0.1);
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.alarm-item:hover {
  border-color: rgba(0, 212, 255, 0.3);
  transform: translateX(3px);
}

.alarm-item--critical {
  border-left: 3px solid #ff3114;
}

.alarm-item--warning {
  border-left: 3px solid #ffbc00;
}

.alarm-item--info {
  border-left: 3px solid #257dff;
}

.alarm-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  animation: pulse-alarm 2s infinite;
}

.alarm-dot--critical {
  background: #ff3114;
  box-shadow: 0 0 8px rgba(255, 49, 20, 0.6);
}

.alarm-dot--warning {
  background: #ffbc00;
  box-shadow: 0 0 8px rgba(255, 188, 0, 0.6);
}

.alarm-dot--info {
  background: #257dff;
  box-shadow: 0 0 8px rgba(37, 125, 255, 0.6);
}

@keyframes pulse-alarm {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.4;
  }
}

.alarm-tag--critical {
  background: rgba(255, 49, 20, 0.2);
  color: #ff3114;
}

.alarm-tag--warning {
  background: rgba(255, 188, 0, 0.2);
  color: #ffbc00;
}

.alarm-tag--info {
  background: rgba(37, 125, 255, 0.2);
  color: #257dff;
}

/* 子菜单 */
.submenu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 14px;
  background: linear-gradient(135deg, rgba(15, 23, 50, 0.6) 0%, rgba(10, 18, 40, 0.8) 100%);
  border: 1px solid rgba(37, 125, 255, 0.15);
  border-radius: 6px;
  cursor: pointer;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
  text-align: left;
  width: 100%;
}

.submenu-item:hover {
  border-color: rgba(0, 212, 255, 0.4);
  background: linear-gradient(135deg, rgba(15, 23, 50, 0.8) 0%, rgba(10, 18, 40, 0.9) 100%);
  transform: translateX(4px);
}

.submenu-item--active {
  border-color: #00d4ff;
  background: linear-gradient(135deg, rgba(0, 212, 255, 0.15) 0%, rgba(37, 125, 255, 0.1) 100%);
  box-shadow: 0 0 12px rgba(0, 212, 255, 0.2);
}

.submenu-number {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: linear-gradient(135deg, #257dff 0%, #00d4ff 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
  color: white;
  flex-shrink: 0;
}

.submenu-item--active .submenu-number {
  background: linear-gradient(135deg, #00d4ff 0%, #257dff 100%);
  box-shadow: 0 0 8px rgba(0, 212, 255, 0.5);
}

.submenu-label {
  font-size: 13px;
  color: #c3cbde;
  flex: 1;
}

.submenu-item--active .submenu-label {
  color: white;
  font-weight: 500;
}

.submenu-count {
  font-size: 12px;
  color: #00d4ff;
  font-family: monospace;
  font-weight: bold;
}
</style>
