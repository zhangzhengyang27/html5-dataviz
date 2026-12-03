<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import BigScreenContainer from '../components/BigScreenContainer.vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import DatavDecorations from '@/components/datav/DatavDecorations.vue'
import ChartMixedBarLine from './components/ChartMixedBarLine.vue'
import ChartAreaLine from './components/ChartAreaLine.vue'
import ChartStackedBar from './components/ChartStackedBar.vue'
import ChartHorizontalBar from './components/ChartHorizontalBar.vue'
import ChartBarLineCombo from './components/ChartBarLineCombo.vue'
import ChartRosePie from './components/ChartRosePie.vue'
import ChartGaugePie from './components/ChartGaugePie.vue'

defineOptions({ name: 'DataAnalysisTemplatePage' })
const currentTime = ref('')
let timer: ReturnType<typeof setInterval> | null = null

function formatTime(num: number): string {
  return num < 10 ? '0' + num : String(num)
}

function updateTime() {
  const dt = new Date()
  const y = dt.getFullYear()
  const mt = dt.getMonth() + 1
  const day = dt.getDate()
  const h = dt.getHours()
  const m = dt.getMinutes()
  const s = dt.getSeconds()
  currentTime.value =
    y +
    '/' +
    formatTime(mt) +
    '/' +
    formatTime(day) +
    ' ' +
    formatTime(h) +
    ':' +
    formatTime(m) +
    ':' +
    formatTime(s)
}

onMounted(() => {
  updateTime()
  timer = setInterval(updateTime, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

const tableData = [
  { name: '字段', col1: '8098', col2: '19.80%', col3: '22', col4: '368' },
  { name: '字段', col1: '7506', col2: '6.70%', col3: '22', col4: '339' },
  { name: '字段', col1: '3261', col2: '32.30%', col3: '10', col4: '325.7' },
  { name: '字段', col1: '1993', col2: '201%', col3: '10', col4: '199' },
]
</script>

<style scoped>
/* 主背景：原实现引用了不存在的 /shared-assets/bigscreen/bg.jpg（dev 会被 SPA
   fallback 成 HTML，图片静默解码失败）。改为纯 CSS 分层渐变，零资源依赖且离线可用。 */
.data-analysis-bg {
  background:
    radial-gradient(1200px 600px at 50% -10%, rgba(0, 122, 255, 0.22), transparent 70%),
    radial-gradient(900px 520px at 50% 110%, rgba(0, 212, 255, 0.1), transparent 70%),
    linear-gradient(180deg, #001246 0%, #000d4a 45%, #000a38 100%);
  position: relative;
}

.data-analysis-bg::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background:
    radial-gradient(circle at 15% 50%, rgba(0, 212, 255, 0.04) 0%, transparent 50%),
    radial-gradient(circle at 85% 50%, rgba(37, 125, 255, 0.04) 0%, transparent 50%);
  pointer-events: none;
  animation: bgBreath 10s ease-in-out infinite;
}

@keyframes bgBreath {
  0%,
  100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

/* 头部：同理，head_bg.png 不存在，用中线光带代替贴图 */
.header-section {
  background:
    linear-gradient(
      90deg,
      transparent 0%,
      rgba(0, 122, 255, 0.14) 50%,
      transparent 100%
    );
  position: relative;
  overflow: hidden;
}

.header-section::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent 0%, #49bcf7 50%, transparent 100%);
  animation: headerLine 3s ease-in-out infinite;
}

@keyframes headerLine {
  0%,
  100% {
    opacity: 0.4;
  }
  50% {
    opacity: 1;
  }
}

.header-title {
  text-shadow:
    0 0 20px rgba(255, 255, 255, 0.5),
    0 0 40px rgba(73, 188, 247, 0.3);
  animation: titleShimmer 4s ease-in-out infinite;
}

@keyframes titleShimmer {
  0%,
  100% {
    text-shadow:
      0 0 20px rgba(255, 255, 255, 0.5),
      0 0 40px rgba(73, 188, 247, 0.3);
  }
  50% {
    text-shadow:
      0 0 30px rgba(255, 255, 255, 0.8),
      0 0 60px rgba(73, 188, 247, 0.5);
  }
}

.header-time {
  font-family: 'electronicFont', monospace;
  animation: timeFlicker 2s ease-in-out infinite;
}

@keyframes timeFlicker {
  0%,
  100% {
    opacity: 0.7;
  }
  50% {
    opacity: 1;
  }
}

/* 业绩总览 */
.performance-number {
  font-family: Impact, sans-serif;
  background: linear-gradient(180deg, #fef000 0%, #ff9500 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  filter: drop-shadow(0 0 15px rgba(254, 240, 0, 0.5));
  animation: numberPulse 3s ease-in-out infinite;
}

@keyframes numberPulse {
  0%,
  100% {
    filter: drop-shadow(0 0 15px rgba(254, 240, 0, 0.5));
  }
  50% {
    filter: drop-shadow(0 0 25px rgba(254, 240, 0, 0.8));
  }
}

.performance-label {
  text-shadow: 0 0 10px rgba(255, 255, 255, 0.3);
}

.performance-unit {
  background: linear-gradient(180deg, #fef000 0%, #ff9500 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.performance-border {
  border-image: linear-gradient(
      90deg,
      transparent 0%,
      rgba(73, 188, 247, 0.5) 50%,
      transparent 100%
    )
    1;
  animation: borderShine 3s ease-in-out infinite;
}

@keyframes borderShine {
  0%,
  100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

/* 饼图标签 */
.gauge-label {
  text-shadow: 0 0 8px rgba(255, 255, 255, 0.4);
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.gauge-label:hover {
  text-shadow: 0 0 15px rgba(255, 255, 255, 0.8);
  transform: scale(1.05);
}

.gauge-ring {
  animation: ringPulse 3s ease-in-out infinite;
}

@keyframes ringPulse {
  0%,
  100% {
    opacity: 0.5;
    box-shadow: 0 0 5px rgba(73, 188, 247, 0.3);
  }
  50% {
    opacity: 0.8;
    box-shadow: 0 0 15px rgba(73, 188, 247, 0.5);
  }
}

/* 表格样式 */
.data-table {
  width: 100%;
  text-align: center;
}

.data-table thead th {
  font-size: 16px;
  padding: 10px;
  background: linear-gradient(180deg, rgba(0, 212, 255, 0.15) 0%, rgba(37, 125, 255, 0.05) 100%);
  border-bottom: 1px solid rgba(73, 188, 247, 0.3);
  color: #49bcf7;
  font-weight: 500;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.data-table thead th:hover {
  background: linear-gradient(180deg, rgba(0, 212, 255, 0.25) 0%, rgba(37, 125, 255, 0.1) 100%);
  text-shadow: 0 0 10px rgba(73, 188, 247, 0.5);
}

.data-table tbody tr {
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.data-table tbody tr:hover {
  background: linear-gradient(
    90deg,
    rgba(0, 212, 255, 0.1) 0%,
    rgba(37, 125, 255, 0.05) 50%,
    rgba(0, 212, 255, 0.1) 100%
  );
  transform: scale(1.01);
  box-shadow: 0 0 15px rgba(73, 188, 247, 0.2);
}

.data-table tbody td {
  font-size: 16px;
  padding: 10px;
  color: rgba(255, 255, 255, 0.6);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.data-table tbody tr:hover td {
  color: rgba(255, 255, 255, 0.9);
  text-shadow: 0 0 8px rgba(255, 255, 255, 0.3);
}

.data-table tbody td:first-child {
  color: rgba(255, 255, 255, 0.4);
  font-weight: 500;
}

.data-table tbody tr:hover td:first-child {
  color: #49bcf7;
}
</style>

<template>
  <BigScreenContainer>
    <div class="data-analysis-bg w-full h-full flex flex-col overflow-hidden">
      <!-- Header -->
      <div class="header-section shrink-0 h-[84px] relative flex items-center justify-center">
        <h1
          class="header-title text-white text-center text-[32px] leading-[64px] tracking-[-1px] font-bold"
        >
          大数据可视化系统数据分析通用模版
        </h1>
        <div
          class="header-time absolute right-[15px] top-0 leading-[60px] text-white/70 text-[18px] pr-[10px]"
        >
          {{ currentTime }}
        </div>
      </div>

      <!-- Main Content -->
      <div class="flex-1 min-h-0 px-5 pb-5">
        <div class="flex gap-4 h-full">
          <!-- Left Column - 30% -->
          <div class="w-[30%] flex flex-col gap-4 h-full">
            <DatavPanel title="标题名称" :border-box="DatavBorderBox" class="flex-1 min-h-0">
              <template #decoration>
                <DatavDecorations type="1" />
              </template>
              <div class="h-full">
                <ChartHorizontalBar />
              </div>
            </DatavPanel>
            <DatavPanel title="标题名称" :border-box="DatavBorderBox" class="flex-1 min-h-0">
              <template #decoration>
                <DatavDecorations type="1" />
              </template>
              <div class="h-full">
                <ChartStackedBar />
              </div>
            </DatavPanel>
          </div>

          <!-- Center Column - 40% -->
          <div class="w-[40%] flex flex-col gap-4 h-full">
            <!-- Top Stats Row -->
            <div class="flex gap-4 h-[calc(20%-16px)]">
              <!-- Left: Big Number -->
              <div class="w-1/2">
                <DatavBorderBox type="12" class="h-full">
                  <div class="flex flex-col items-center justify-center h-full px-[20px]">
                    <p class="performance-label text-white/80 text-[18px] mb-[10px]">业绩总览</p>
                    <h1
                      class="flex items-center justify-center performance-border text-[64px] font-normal tracking-[2px] border-t border-b border-white/10 py-[5px] w-full"
                    >
                      <span class="performance-number text-[80px]">30500</span>
                      <span class="performance-unit text-[32px] ml-[5px]">万</span>
                    </h1>
                  </div>
                </DatavBorderBox>
              </div>
              <!-- Right: 3 Pie Charts -->
              <div class="w-1/2">
                <div class="flex h-full">
                  <div class="w-1/3 flex flex-col items-center">
                    <div class="gauge-label text-white text-[16px] text-center py-[20px]">
                      标题名称
                    </div>
                    <div class="flex-1 w-full relative">
                      <ChartGaugePie :value="81" color="#eaff00" />
                      <div
                        class="absolute inset-0 flex items-center justify-center pointer-events-none"
                      >
                        <div
                          class="gauge-ring w-[60px] h-[60px] rounded-full border border-[#49bcf7]"
                        ></div>
                      </div>
                    </div>
                  </div>
                  <div class="w-1/3 flex flex-col items-center">
                    <div class="gauge-label text-white text-[16px] text-center py-[20px]">
                      标题名称
                    </div>
                    <div class="flex-1 w-full relative">
                      <ChartGaugePie :value="17" color="#ea4d4d" />
                      <div
                        class="absolute inset-0 flex items-center justify-center pointer-events-none"
                      >
                        <div
                          class="gauge-ring w-[60px] h-[60px] rounded-full border border-[#49bcf7]"
                        ></div>
                      </div>
                    </div>
                  </div>
                  <div class="w-1/3 flex flex-col items-center">
                    <div class="gauge-label text-white text-[16px] text-center py-[20px]">
                      标题名称
                    </div>
                    <div class="flex-1 w-full relative">
                      <ChartGaugePie :value="2" color="#395ee6" />
                      <div
                        class="absolute inset-0 flex items-center justify-center pointer-events-none"
                      >
                        <div
                          class="gauge-ring w-[60px] h-[60px] rounded-full border border-[#49bcf7]"
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <!-- Middle Chart -->
            <DatavPanel title="标题名称" :border-box="DatavBorderBox" class="flex-[38] min-h-0">
              <template #decoration>
                <DatavDecorations type="1" />
              </template>
              <div class="h-full">
                <ChartMixedBarLine />
              </div>
            </DatavPanel>
            <!-- Bottom Chart -->
            <DatavPanel title="标题名称" :border-box="DatavBorderBox" class="flex-[42] min-h-0">
              <template #decoration>
                <DatavDecorations type="1" />
              </template>
              <div class="h-full">
                <ChartAreaLine />
              </div>
            </DatavPanel>
          </div>

          <!-- Right Column - 30% -->
          <div class="w-[30%] flex flex-col gap-4 h-full">
            <DatavPanel title="标题名称" :border-box="DatavBorderBox" class="flex-1 min-h-0">
              <template #decoration>
                <DatavDecorations type="1" />
              </template>
              <div class="h-full">
                <ChartBarLineCombo />
              </div>
            </DatavPanel>
            <!-- Table -->
            <DatavPanel title="标题名称" :border-box="DatavBorderBox" class="flex-1 min-h-0">
              <template #decoration>
                <DatavDecorations type="1" />
              </template>
              <div class="w-full h-full overflow-auto">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th></th>
                      <th>字段</th>
                      <th>字段</th>
                      <th>字段</th>
                      <th>字段</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, index) in tableData" :key="index">
                      <td>{{ row.name }}</td>
                      <td>{{ row.col1 }}</td>
                      <td>{{ row.col2 }}</td>
                      <td>{{ row.col3 }}</td>
                      <td>{{ row.col4 }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </DatavPanel>
            <DatavPanel title="标题名称" :border-box="DatavBorderBox" class="flex-1 min-h-0">
              <template #decoration>
                <DatavDecorations type="1" />
              </template>
              <div class="h-full">
                <ChartRosePie />
              </div>
            </DatavPanel>
          </div>
        </div>
      </div>
    </div>
  </BigScreenContainer>
</template>
