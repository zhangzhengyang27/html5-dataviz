<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import BigScreenContainer from '../components/BigScreenContainer.vue'
import BigScreenHeader from '../components/BigScreenHeader.vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import NumberFlop from '../dashboard/components/NumberFlop.vue'

defineOptions({ name: 'CoolDataCenterPage' })
// 顶部指标数据
const topIndicators = ref([
  {
    title: '总销售额',
    value: 6890.69,
    icon: '💰',
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  },
  {
    title: '订单数量',
    value: 6090.99,
    icon: '📦',
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  },
  {
    title: '用户数量',
    value: 2890.39,
    icon: '',
    gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  },
  {
    title: '转化率',
    value: 75.9,
    icon: '',
    gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  },
])

// 排行榜数据
const rankingData = ref([
  {
    name: '华东区域',
    value: 98.5,
    color: '#f78cf3',
    gradient: 'linear-gradient(90deg, #f093fb 0%, #f5576c 100%)',
  },
  {
    name: '华南区域',
    value: 88.5,
    color: '#e7feb8',
    gradient: 'linear-gradient(90deg, #4facfe 0%, #00f2fe 100%)',
  },
  {
    name: '华北区域',
    value: 68.5,
    color: '#fdea8a',
    gradient: 'linear-gradient(90deg, #43e97b 0%, #38f9d7 100%)',
  },
  {
    name: '西南区域',
    value: 40.5,
    color: '#8ff9f8',
    gradient: 'linear-gradient(90deg, #fa709a 0%, #fee140 100%)',
  },
  {
    name: '西北区域',
    value: 22.5,
    color: '#d890fa',
    gradient: 'linear-gradient(90deg, #a8edea 0%, #fed6e3 100%)',
  },
  {
    name: '东北区域',
    value: 10.5,
    color: '#05d1fc',
    gradient: 'linear-gradient(90deg, #d299c2 0%, #fef9d7 100%)',
  },
])

// 概览数据
const overviewData = ref([
  { value: 23, label: '今日收益' },
  { value: 107, label: '本月收益' },
  { value: 107, label: '历史收益' },
  { value: 23, label: '今日订单' },
  { value: 23, label: '本月订单' },
  { value: 23, label: '历史订单' },
])

// 表格数据
const tableHeaders = ['用户', '类型号', '类别一', '类别二', '类别三']
const tableData = ref([
  ['张三', '11', '类别一', '类别二', '类别三'],
  ['李四', '12', '类别一', '类别二', '类别三'],
  ['王五', '13', '类别一', '类别二', '类别三'],
  ['赵六', '14', '类别一', '类别二', '类别三'],
  ['钱七', '15', '类别一', '类别二', '类别三'],
  ['孙八', '16', '类别一', '类别二', '类别三'],
])

// ECharts 实例
const barChartRef = ref<HTMLElement>()
const lineChartRef = ref<HTMLElement>()
const pieChartRef = ref<HTMLElement>()
let barChart: echarts.ECharts | null = null
let lineChart: echarts.ECharts | null = null
let pieChart: echarts.ECharts | null = null

// 柱状图配置
const initBarChart = () => {
  if (!barChartRef.value) return
  barChart = echarts.init(barChartRef.value)
  const dataAxis = [
    '1日',
    '2日',
    '3日',
    '4日',
    '5日',
    '6日',
    '7日',
    '8日',
    '9日',
    '10日',
    '11日',
    '12日',
    '13日',
    '14日',
    '15日',
  ]
  const data = [220, 182, 191, 234, 290, 330, 310, 123, 442, 321, 90, 149, 210, 122, 200]
  const yMax = 500
  const dataShadow = data.map(() => yMax)

  barChart.setOption({
    grid: { top: 20, right: 20, bottom: 30, left: 50 },
    xAxis: {
      data: dataAxis,
      axisLabel: {
        interval: 0,
        color: '#c3cbde',
        fontSize: 11,
      },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#c3cbde', fontSize: 11 },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
    },
    dataZoom: [{ type: 'inside' }],
    series: [
      {
        type: 'bar',
        itemStyle: { color: 'rgba(255,255,255,0.03)' },
        barGap: '-100%',
        barCategoryGap: '40%',
        data: dataShadow,
        animation: false,
      },
      {
        type: 'bar',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#00d4ff' },
            { offset: 1, color: '#257dff' },
          ]),
        },
        emphasis: {
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#00f2fe' },
              { offset: 1, color: '#4facfe' },
            ]),
          },
        },
        data,
      },
    ],
  })
}

// 折线图配置
const initLineChart = () => {
  if (!lineChartRef.value) return
  lineChart = echarts.init(lineChartRef.value)
  lineChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: {
      textStyle: { color: '#c3cbde', fontSize: 12 },
      right: '5%',
      top: 0,
      data: ['折线一', '折线二'],
    },
    grid: { top: 40, right: 20, bottom: 30, left: 50 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      axisLabel: { color: '#c3cbde', fontSize: 11 },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
      data: ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00'],
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#c3cbde', fontSize: 11 },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
    },
    series: [
      {
        name: '折线一',
        type: 'line',
        smooth: true,
        data: [280, 102, 191, 134, 390, 230, 210],
        itemStyle: { color: '#00d4ff' },
        lineStyle: { color: '#00d4ff', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(0, 212, 255, 0.3)' },
            { offset: 1, color: 'rgba(0, 212, 255, 0)' },
          ]),
        },
      },
      {
        name: '折线二',
        type: 'line',
        smooth: true,
        data: [100, 132, 131, 234, 290, 330, 110],
        itemStyle: { color: '#7b2fff' },
        lineStyle: { color: '#7b2fff', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(123, 47, 255, 0.3)' },
            { offset: 1, color: 'rgba(123, 47, 255, 0)' },
          ]),
        },
      },
    ],
  })
}

// 饼图配置
const initPieChart = () => {
  if (!pieChartRef.value) return
  pieChart = echarts.init(pieChartRef.value)
  pieChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: {
      type: 'scroll',
      orient: 'vertical',
      right: 10,
      top: 'center',
      textStyle: { color: '#c3cbde', fontSize: 11 },
      itemWidth: 10,
      itemHeight: 10,
    },
    color: ['#00d4ff', '#f093fb', '#4facfe', '#43e97b', '#fa709a'],
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['40%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 6,
          borderColor: '#0a1128',
          borderWidth: 2,
        },
        label: { show: false },
        emphasis: {
          label: { show: true, fontSize: 12, fontWeight: 'bold' },
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)',
          },
        },
        data: [
          { value: 1548, name: '幽州' },
          { value: 535, name: '荆州' },
          { value: 510, name: '兖州' },
          { value: 634, name: '益州' },
          { value: 735, name: '西凉' },
        ],
      },
    ],
  })
}

const handleResize = () => {
  barChart?.resize()
  lineChart?.resize()
  pieChart?.resize()
}

onMounted(() => {
  setTimeout(() => {
    initBarChart()
    initLineChart()
    initPieChart()
  }, 100)
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  barChart?.dispose()
  lineChart?.dispose()
  pieChart?.dispose()
})
</script>

<template>
  <BigScreenContainer>
    <div class="w-full h-full flex flex-col">
      <!-- 顶部标题 -->
      <BigScreenHeader title="智能大屏数据中心" />

      <!-- 主体内容 -->
      <main class="flex-1 min-h-0 px-5 pb-5 flex gap-4">
        <!-- 左侧 70% -->
        <div class="w-[70%] flex flex-col gap-4">
          <!-- 顶部指标卡片 -->
          <div class="flex gap-4 shrink-0">
            <div v-for="(item, index) in topIndicators" :key="index" class="flex-1 indicator-card">
              <div class="indicator-card__icon" :style="{ background: item.gradient }">
                <span class="text-xl">{{ item.icon }}</span>
              </div>
              <div class="flex-1 min-w-0">
                <h3 class="text-[13px] text-[#c3cbde] mb-1 truncate">{{ item.title }}</h3>
                <p class="text-[24px] font-bold text-[#00d4ff] font-mono indicator-value">
                  <NumberFlop :config="{ number: [item.value], content: '{nt}' }" />
                </p>
              </div>
            </div>
          </div>

          <!-- 中间图表区域 -->
          <div class="flex-1 min-h-0 flex gap-4">
            <!-- 左侧柱状图 -->
            <div class="w-[60%] h-full">
              <DatavPanel title="数据柱状图" :border-box="DatavBorderBox" class="flex-1 min-h-0">
                <div ref="barChartRef" class="w-full h-full" />
              </DatavPanel>
            </div>

            <!-- 右侧排行榜 -->
            <div class="w-[40%] h-full">
              <DatavPanel title="排行榜" :border-box="DatavBorderBox" class="flex-1 min-h-0">
                <div class="flex flex-col gap-3 h-full overflow-hidden">
                  <div v-for="(item, index) in rankingData" :key="index" class="ranking-item">
                    <div class="flex items-center gap-2 mb-1">
                      <span class="ranking-rank" :class="`ranking-rank--${index + 1}`">
                        {{ index + 1 }}
                      </span>
                      <span class="text-[13px] text-white font-medium flex-1 truncate">{{
                        item.name
                      }}</span>
                      <span class="text-[13px] font-mono" :style="{ color: item.color }"
                        >{{ item.value }}%</span
                      >
                    </div>
                    <div class="h-[6px] bg-white/10 rounded-full overflow-hidden">
                      <div
                        class="h-full rounded-full transition-all duration-1000 ranking-bar"
                        :style="{ width: item.value + '%', background: item.gradient }"
                      />
                    </div>
                  </div>
                </div>
              </DatavPanel>
            </div>
          </div>

          <!-- 底部图表区域 -->
          <div class="flex-1 min-h-0 flex gap-4">
            <!-- 左侧折线图 -->
            <div class="w-[60%] h-full">
              <DatavPanel title="趋势折线图" :border-box="DatavBorderBox" class="flex-1 min-h-0">
                <div ref="lineChartRef" class="w-full h-full" />
              </DatavPanel>
            </div>

            <!-- 右侧数据卡片 -->
            <div class="w-[40%] h-full">
              <DatavPanel title="数据概览" :border-box="DatavBorderBox" class="flex-1 min-h-0">
                <div class="grid grid-cols-3 grid-rows-2 gap-3 h-full">
                  <div v-for="(item, index) in overviewData" :key="index" class="overview-card">
                    <p class="text-[22px] font-bold text-[#00d4ff] font-mono overview-value">
                      {{ item.value }}
                    </p>
                    <p class="text-[12px] text-[#c3cbde] mt-1">{{ item.label }}</p>
                  </div>
                </div>
              </DatavPanel>
            </div>
          </div>
        </div>

        <!-- 右侧 30% -->
        <div class="w-[30%] flex flex-col gap-4">
          <!-- 饼图 -->
          <div class="flex-1 flex flex-col min-h-0">
            <DatavPanel title="数据情况统计" :border-box="DatavBorderBox" class="flex-1 min-h-0">
              <div ref="pieChartRef" class="w-full h-full" />
            </DatavPanel>
          </div>

          <!-- 滚动列表 -->
          <div class="flex-1 min-h-0">
            <DatavPanel title="实时数据" :border-box="DatavBorderBox" class="flex-1 min-h-0">
              <div class="h-full flex flex-col">
                <div class="table-header">
                  <div
                    v-for="header in tableHeaders"
                    :key="header"
                    class="flex-1 text-center text-[12px]"
                  >
                    {{ header }}
                  </div>
                </div>
                <div class="flex-1 overflow-hidden relative">
                  <div class="animate-scroll">
                    <div
                      v-for="(row, index) in [...tableData, ...tableData]"
                      :key="index"
                      class="table-row"
                    >
                      <div
                        v-for="(cell, cellIndex) in row"
                        :key="cellIndex"
                        class="flex-1 text-center text-[12px]"
                      >
                        {{ cell }}
                      </div>
                    </div>
                  </div>
                </div>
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
  gap: 12px;
  padding: 12px 16px;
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
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.indicator-value {
  text-shadow: 0 0 12px rgba(0, 212, 255, 0.5);
}

/* 排行榜 */
.ranking-item {
  padding: 8px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.ranking-item:last-child {
  border-bottom: none;
}

.ranking-rank {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: bold;
  color: white;
  flex-shrink: 0;
}

.ranking-rank--1 {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}
.ranking-rank--2 {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}
.ranking-rank--3 {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}
.ranking-rank--4,
.ranking-rank--5,
.ranking-rank--6 {
  background: rgba(255, 255, 255, 0.2);
}

.ranking-bar {
  box-shadow: 0 0 8px currentColor;
}

/* 概览卡片 */
.overview-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 12px 8px;
  background: linear-gradient(135deg, rgba(37, 125, 255, 0.05) 0%, rgba(0, 212, 255, 0.02) 100%);
  border-radius: 8px;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.overview-card:hover {
  background: linear-gradient(135deg, rgba(37, 125, 255, 0.1) 0%, rgba(0, 212, 255, 0.05) 100%);
  transform: translateY(-2px);
}

.overview-value {
  text-shadow: 0 0 12px rgba(0, 212, 255, 0.5);
}

/* 表格 */
.table-header {
  display: flex;
  background: linear-gradient(90deg, rgba(37, 125, 255, 0.15) 0%, rgba(0, 212, 255, 0.1) 100%);
  padding: 8px 0;
  margin-bottom: 8px;
  border-radius: 4px;
  color: #00d4ff;
  font-weight: 500;
}

.table-row {
  display: flex;
  padding: 6px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  color: #c3cbde;
}

.table-row:hover {
  background: rgba(37, 125, 255, 0.05);
}

/* 滚动动画 */
@keyframes scrollUp {
  0% {
    transform: translate3d(0, 0, 0);
  }
  100% {
    transform: translate3d(0, -50%, 0);
  }
}

.animate-scroll {
  animation: scrollUp 14s linear infinite;
}
</style>
