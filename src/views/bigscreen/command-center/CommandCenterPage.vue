<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import BigScreenContainer from '../components/BigScreenContainer.vue'
import BigScreenHeader from '../components/BigScreenHeader.vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import DatavDecorations from '@/components/datav/DatavDecorations.vue'
import ChinaMapChart from './components/ChinaMapChart.vue'
import OrderStatusChart from './components/OrderStatusChart.vue'
import ProductPieChart from './components/ProductPieChart.vue'
import BusinessProgressChart from './components/BusinessProgressChart.vue'
import QualityBarChart from './components/QualityBarChart.vue'
import PlanLineChart from './components/PlanLineChart.vue'
import WordCloudChart from './components/WordCloudChart.vue'
import RingProgressChart from './components/RingProgressChart.vue'
import GaugeChart from './components/GaugeChart.vue'

defineOptions({ name: 'CommandCenterPage' })
// 当前时间
const currentTime = ref('')
const refreshTime = ref('')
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
  refreshTime.value = `最后刷新时间：${now.toLocaleDateString()} ${now.toLocaleTimeString()}`
}

// 环形进度条数据（年/月/日各4个）
const yearProgress = ref([
  { title: '计划生产', value: 0, max: 0, unit: '台' },
  { title: '已接订单', value: 0, max: 0, unit: '台' },
  { title: '已经完成', value: 0, max: 0, unit: '台' },
  { title: '计划完成率', value: 0, max: 100, unit: '%' },
])
const monthProgress = ref([
  { title: '计划生产', value: 0, max: 0, unit: '台' },
  { title: '已接订单', value: 0, max: 0, unit: '台' },
  { title: '已经完成', value: 0, max: 0, unit: '台' },
  { title: '计划完成率', value: 0, max: 100, unit: '%' },
])
const dayProgress = ref([
  { title: '计划生产', value: 0, max: 0, unit: '台' },
  { title: '已接订单', value: 0, max: 0, unit: '台' },
  { title: '已经完成', value: 0, max: 0, unit: '台' },
  { title: '计划完成率', value: 0, max: 100, unit: '%' },
])

// 仪表盘数据
const gaugeData = ref([
  { name: '水', value: 0 },
  { name: '电', value: 0 },
  { name: '天然气', value: 0 },
  { name: '压缩空气', value: 0 },
  { name: '蒸汽', value: 0 },
])

// 投诉数据
const complaintData = ref({
  currentDate: '',
  rows: [
    { label: '已处理', values: [48, 48, 48, 48, 48, 48] },
    { label: '处理中', values: [34, 34, 34, 34, 34, 34] },
    { label: '未处理', values: [30, 28, 28, 26, 25, 8] },
    { label: '合计', values: [30, 28, 28, 26, 25, 8] },
  ],
  totals: [22, 65, 44],
})

// 刷新数据
function refreshData() {
  // 投诉表的表头日期此前从未被赋值（2026-12 审计修正）
  complaintData.value.currentDate = new Date().toLocaleDateString('zh-CN')
  // 年进度条
  let maxg = Math.round(Math.random() * 500) + 400
  let n1 = Math.round(Math.random() * (maxg - 100)) + 100
  let n2 = Math.round(Math.random() * (n1 - 50)) + 50
  let n3 = parseFloat(((n2 / maxg) * 100).toFixed(2))
  yearProgress.value = [
    { title: '计划生产', value: maxg, max: maxg, unit: '台' },
    { title: '已接订单', value: n1, max: maxg, unit: '台' },
    { title: '已经完成', value: n2, max: maxg, unit: '台' },
    { title: '计划完成率', value: n3, max: 100, unit: '%' },
  ]

  // 月进度条
  maxg = Math.round(Math.random() * maxg) + 1
  n1 = Math.round(Math.random() * maxg) + 1
  n2 = Math.round(Math.random() * n1)
  n3 = parseFloat(((n2 / maxg) * 100).toFixed(2))
  monthProgress.value = [
    { title: '计划生产', value: maxg, max: maxg, unit: '台' },
    { title: '已接订单', value: n1, max: maxg, unit: '台' },
    { title: '已经完成', value: n2, max: maxg, unit: '台' },
    { title: '计划完成率', value: n3, max: 100, unit: '%' },
  ]

  // 日进度条
  maxg = Math.round(Math.random() * maxg) + 1
  n1 = Math.round(Math.random() * maxg) + 1
  n2 = Math.round(Math.random() * n1)
  n3 = parseFloat(((n2 / maxg) * 100).toFixed(2))
  dayProgress.value = [
    { title: '计划生产', value: maxg, max: maxg, unit: '台' },
    { title: '已接订单', value: n1, max: maxg, unit: '台' },
    { title: '已经完成', value: n2, max: maxg, unit: '台' },
    { title: '计划完成率', value: n3, max: 100, unit: '%' },
  ]

  // 仪表盘
  gaugeData.value = gaugeData.value.map((item) => ({
    ...item,
    value: parseFloat((Math.random() * 100).toFixed(2)),
  }))

  // 投诉数据随机变化
  const newRows = complaintData.value.rows.map((row) => ({
    ...row,
    values: row.values.map(() => Math.round(Math.random() * 50) + 10),
  }))
  complaintData.value = {
    ...complaintData.value,
    rows: newRows,
    totals: [
      Math.round(Math.random() * 50) + 10,
      Math.round(Math.random() * 50) + 10,
      Math.round(Math.random() * 50) + 10,
    ],
  }
}

let refreshTimer: number | null = null

onMounted(() => {
  updateTime()
  timer = window.setInterval(updateTime, 1000)
  refreshData()
  refreshTimer = window.setInterval(refreshData, 5000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
  if (refreshTimer) clearInterval(refreshTimer)
})
</script>

<template>
  <BigScreenContainer>
    <div class="w-full h-full flex flex-col relative overflow-hidden command-center-bg">
      <!-- 顶部标题 -->
      <BigScreenHeader title="作战指挥室可视化平台" />

      <!-- 刷新时间 -->
      <div class="refresh-time">
        {{ refreshTime }}
      </div>

      <!-- 主体内容区域 -->
      <main class="flex-1 min-h-0 px-4 pb-4 flex flex-col gap-3">
        <!-- 第一行：年/月/日进度条 + 仪表盘 -->
        <div class="flex gap-3 h-[28%] min-h-[200px]">
          <!-- 左侧：年进度条 -->
          <div class="w-[18%] flex flex-col min-w-[200px]">
            <div class="section-title">年度指标</div>
            <div class="flex-1 grid grid-cols-2 gap-1 min-h-0">
              <RingProgressChart
                v-for="(item, index) in yearProgress"
                :key="index"
                :title="item.title"
                :value="item.value"
                :max="item.max"
                :unit="item.unit"
              />
            </div>
          </div>

          <!-- 中间：月进度条 -->
          <div class="w-[18%] flex flex-col min-w-[200px]">
            <div class="section-title">月度指标</div>
            <div class="flex-1 grid grid-cols-2 gap-1 min-h-0">
              <RingProgressChart
                v-for="(item, index) in monthProgress"
                :key="index"
                :title="item.title"
                :value="item.value"
                :max="item.max"
                :unit="item.unit"
              />
            </div>
          </div>

          <!-- 右侧：日进度条 + 仪表盘 -->
          <div class="flex-1 flex gap-3 min-w-[400px]">
            <div class="w-[40%] flex flex-col">
              <div class="section-title">每日指标</div>
              <div class="flex-1 grid grid-cols-2 gap-1 min-h-0">
                <RingProgressChart
                  v-for="(item, index) in dayProgress"
                  :key="index"
                  :title="item.title"
                  :value="item.value"
                  :max="item.max"
                  :unit="item.unit"
                />
              </div>
            </div>
            <div class="flex-1 flex flex-col">
              <div class="section-title">实时监控</div>
              <div class="flex-1 grid grid-cols-5 gap-1 min-h-0">
                <GaugeChart
                  v-for="(item, index) in gaugeData"
                  :key="index"
                  :name="item.name"
                  :value="item.value"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- 第二行：订单螺旋图 + 地图 + 产品饼图 + 业务进展 -->
        <div class="flex gap-3 h-[35%] min-h-[250px]">
          <!-- 左侧：订单状态螺旋图 -->
          <div class="w-[22%] h-full">
            <DatavPanel title="订单完成情况" :border-box="DatavBorderBox" class="h-full">
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="w-full h-full">
                <OrderStatusChart />
              </div>
            </DatavPanel>
          </div>

          <!-- 中间：中国地图 -->
          <div class="flex-1 h-full">
            <DatavPanel title="战略布局分布" :border-box="DatavBorderBox" class="h-full">
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="w-full h-full">
                <ChinaMapChart />
              </div>
            </DatavPanel>
          </div>

          <!-- 右侧：产品饼图 + 业务进展 -->
          <div class="w-[22%] flex flex-col gap-3 h-full">
            <div class="h-[55%] min-h-0">
              <DatavPanel title="产品销售分布" :border-box="DatavBorderBox" class="h-full">
                <template #decoration>
                  <DatavDecorations type="1" class="w-[100px]" />
                </template>
                <div class="w-full h-full">
                  <ProductPieChart />
                </div>
              </DatavPanel>
            </div>
            <div class="flex-1 min-h-0">
              <DatavPanel title="业务进展" :border-box="DatavBorderBox" class="h-full">
                <template #decoration>
                  <DatavDecorations type="1" class="w-[100px]" />
                </template>
                <div class="w-full h-full">
                  <BusinessProgressChart />
                </div>
              </DatavPanel>
            </div>
          </div>
        </div>

        <!-- 第三行：生产计划 + 质量 + 投诉 + 词云 -->
        <div class="flex gap-3 flex-1 min-h-[200px]">
          <!-- 生产计划 -->
          <div class="w-[22%] h-full">
            <DatavPanel title="生产计划完成" :border-box="DatavBorderBox" class="h-full">
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="w-full h-full">
                <PlanLineChart />
              </div>
            </DatavPanel>
          </div>

          <!-- 生产质量 -->
          <div class="w-[22%] h-full">
            <DatavPanel title="生产质量分析" :border-box="DatavBorderBox" class="h-full">
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="w-full h-full">
                <QualityBarChart />
              </div>
            </DatavPanel>
          </div>

          <!-- 客服及投诉 -->
          <div class="w-[22%] h-full">
            <DatavPanel title="客服及投诉" :border-box="DatavBorderBox" class="h-full">
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="w-full h-full flex flex-col">
                <div class="complaint-date">
                  {{ complaintData.currentDate }}
                </div>
                <div class="flex-1 overflow-auto">
                  <table class="complaint-table">
                    <thead>
                      <tr>
                        <th rowspan="2"></th>
                        <th colspan="2">产品投诉</th>
                        <th colspan="2">物流投诉</th>
                        <th colspan="2">售后投诉</th>
                      </tr>
                      <tr>
                        <th>质量</th>
                        <th>服务</th>
                        <th>质量</th>
                        <th>服务</th>
                        <th>质量</th>
                        <th>服务</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(row, rIndex) in complaintData.rows" :key="rIndex">
                        <td>
                          {{ row.label }}
                        </td>
                        <td v-for="(val, vIndex) in row.values" :key="vIndex">
                          {{ val }}
                        </td>
                      </tr>
                      <tr class="total-row">
                        <td>总计</td>
                        <td colspan="2">
                          {{ complaintData.totals[0] }}
                        </td>
                        <td colspan="2">
                          {{ complaintData.totals[1] }}
                        </td>
                        <td colspan="2">
                          {{ complaintData.totals[2] }}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </DatavPanel>
          </div>

          <!-- 词云 -->
          <div class="w-[22%] h-full">
            <DatavPanel title="舆情分析" :border-box="DatavBorderBox" class="h-full">
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="w-full h-full">
                <WordCloudChart />
              </div>
            </DatavPanel>
          </div>
        </div>
      </main>
    </div>
  </BigScreenContainer>
</template>

<style scoped>
/* 刷新时间显示 */
.refresh-time {
  position: absolute;
  top: 16px;
  right: 16px;
  padding: 8px 16px;
  background: linear-gradient(135deg, rgba(0, 212, 255, 0.1) 0%, rgba(37, 125, 255, 0.05) 100%);
  border: 1px solid rgba(0, 212, 255, 0.3);
  border-radius: 20px;
  backdrop-filter: blur(10px);
  font-family: monospace;
  font-size: 14px;
  color: #00f2ff;
  text-shadow: 0 0 8px rgba(0, 242, 255, 0.6);
  animation: refreshPulse 3s ease-in-out infinite;
  z-index: 10;
}

@keyframes refreshPulse {
  0%,
  100% {
    box-shadow: 0 0 12px rgba(0, 212, 255, 0.3);
  }
  50% {
    box-shadow: 0 0 20px rgba(0, 212, 255, 0.5);
  }
}

/* 指标区域标题 */
.section-title {
  text-align: center;
  color: #b7e1ff;
  font-size: 14px;
  margin-bottom: 8px;
  font-weight: bold;
  text-shadow: 0 0 10px rgba(183, 225, 255, 0.5);
  position: relative;
  padding-bottom: 4px;
}

.section-title::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 60%;
  height: 2px;
  background: linear-gradient(90deg, transparent 0%, #00d4ff 50%, transparent 100%);
  animation: titleLineGlow 2s ease-in-out infinite;
}

@keyframes titleLineGlow {
  0%,
  100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

/* 投诉表格样式 */
.complaint-table {
  width: 100%;
  font-size: 14px;
}

.complaint-table th {
  padding: 8px;
  border: 1px solid rgba(0, 102, 153, 0.5);
  background: linear-gradient(135deg, rgba(0, 102, 153, 0.2) 0%, rgba(0, 102, 153, 0.1) 100%);
  color: #b7e1ff;
  font-weight: 500;
  text-align: center;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.complaint-table th:hover {
  background: linear-gradient(135deg, rgba(0, 102, 153, 0.3) 0%, rgba(0, 102, 153, 0.2) 100%);
  box-shadow: inset 0 0 10px rgba(0, 212, 255, 0.2);
}

.complaint-table td {
  padding: 8px;
  border: 1px solid rgba(0, 102, 153, 0.3);
  text-align: center;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.complaint-table tr:nth-child(even) {
  color: white;
}

.complaint-table tr:nth-child(odd) {
  color: #b7e1ff;
  background: rgba(255, 255, 255, 0.05);
}

.complaint-table tbody tr:hover {
  background: linear-gradient(90deg, rgba(0, 212, 255, 0.15) 0%, rgba(37, 125, 255, 0.1) 100%);
  transform: scale(1.02);
  box-shadow: 0 0 15px rgba(0, 212, 255, 0.3);
}

.complaint-table .total-row {
  color: #b7e1ff;
  background: linear-gradient(135deg, rgba(0, 212, 255, 0.1) 0%, rgba(37, 125, 255, 0.05) 100%);
  font-weight: bold;
}

.complaint-table .total-row:hover {
  background: linear-gradient(135deg, rgba(0, 212, 255, 0.2) 0%, rgba(37, 125, 255, 0.1) 100%);
  box-shadow: 0 0 20px rgba(0, 212, 255, 0.4);
}

/* 投诉日期显示 */
.complaint-date {
  text-align: center;
  color: #b7e1ff;
  font-size: 18px;
  margin-bottom: 12px;
  font-weight: bold;
  text-shadow: 0 0 12px rgba(183, 225, 255, 0.6);
  animation: dateGlow 2s ease-in-out infinite;
}

@keyframes dateGlow {
  0%,
  100% {
    text-shadow: 0 0 12px rgba(183, 225, 255, 0.6);
  }
  50% {
    text-shadow:
      0 0 20px rgba(183, 225, 255, 1),
      0 0 30px rgba(0, 212, 255, 0.4);
  }
}

/* 背景样式 */
.command-center-bg {
  background: linear-gradient(135deg, #0a0a0f 0%, #0d1117 50%, #0a0a0f 100%);
  position: relative;
}

.command-center-bg::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background:
    radial-gradient(circle at 20% 30%, rgba(0, 212, 255, 0.05) 0%, transparent 50%),
    radial-gradient(circle at 80% 70%, rgba(37, 125, 255, 0.05) 0%, transparent 50%);
  pointer-events: none;
  animation: bgPulse 8s ease-in-out infinite;
}

@keyframes bgPulse {
  0%,
  100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}
</style>
