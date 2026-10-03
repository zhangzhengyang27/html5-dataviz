<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, defineComponent, h } from 'vue'
import * as echarts from 'echarts'
import BigScreenContainer from '../components/BigScreenContainer.vue'
import BigScreenHeader from '../components/BigScreenHeader.vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import DatavDecorations from '@/components/datav/DatavDecorations.vue'

defineOptions({ name: 'BankDataVizPage' })
// ==========================================
// 数据定义
// ==========================================

// 1. 水平柱状图 - 基金投资
const horizontalBarData = {
  yAxis: ['募集资金', '投资成本', '公允价值'],
  series: [91, 27, 90],
}

// 2. 漏斗图 - 基金投资项目评级分析
const funnelData = [
  { value: 1163, name: '五星' },
  { value: 736, name: '四星' },
  { value: 696, name: '三星' },
  { value: 436, name: '二星' },
  { value: 837, name: '一星' },
]

// 3. 饼图 - 风险监测预警-经营风险
const pieSourceData = [
  { name: '盈利企业', value: 205 },
  { name: '亏损企业', value: 647 },
  { name: '亏损(>50%)', value: 644 },
  { name: '盈利(>50%)', value: 534 },
]

// 4. 玫瑰图 - 风险监测预警-负债企业分析
const pieRoseData = [
  { name: '小于100%', value: 5367 },
  { name: '50%-100%', value: 3343 },
  { name: '大于100%', value: 2520 },
]

// 5. 折线图 - 股票市值实时监测
const lineVisualMapData = [
  { name: '10:00', value: 300 },
  { name: '10:01', value: 301 },
  { name: '10:02', value: 301 },
  { name: '10:03', value: 300 },
  { name: '10:04', value: 300 },
  { name: '10:05', value: 303 },
  { name: '10:06', value: 303 },
  { name: '10:07', value: 303 },
]

// 6. 决策运行监督
const barROAData = {
  xAxis: ['待开始', '进行中', '暂停', '结束', '重启', '放弃'],
  series: [84, 76, 99, 51, 65, 98],
}

// 7. 面积图 - 股权运作
const lineAreaData = {
  xAxis: [
    '9:00',
    '10:00',
    '11:00',
    '12:00',
    '13:00',
    '14:00',
    '15:00',
    '16:00',
    '17:00',
    '18:00',
    '19:00',
    '20:00',
  ],
  series: [686, 450, 987, 549, 598, 631, 644, 340, 168, 216, 190, 310],
}

// 8. 堆叠柱状图 - 资本监管-产权
const barStackedData = [
  [275, 43, 25, 252],
  [159, 44, 13, 409],
  [32, 31, 37, 387],
  [159, 424, 133, 409],
  [322, 381, 397, 387],
]
const barStackedCategories = ['10.11', '10.12', '10.13', '10.14']
const barStackedLegend = ['未并表', '并表', '未标明', '非上市', '上市']

// 9. 标记线柱状图 - 风险监测预警-投资风险
const barMarkLineData = [
  { name: '基金1', value: 2962, itemStyle: { color: 'red' } },
  { name: '基金2', value: 3119 },
  { name: '基金3', value: 4562 },
  { name: '基金4', value: 5024 },
  { name: '基金5', value: 4791 },
  { name: '基金6', value: 4073 },
]

// 10. 中国地图数据
const mapData = [
  { name: '上海', confirmAdd: 484, confirm: 646, nowConfirm: 388 },
  { name: '云南', confirmAdd: 639, confirm: 497, nowConfirm: 315 },
  { name: '内蒙古', confirmAdd: 349, confirm: 570, nowConfirm: 686 },
  { name: '北京', confirmAdd: 373, confirm: 568, nowConfirm: 600 },
  { name: '吉林', confirmAdd: 646, confirm: 396, nowConfirm: 512 },
  { name: '四川', confirmAdd: 749, confirm: 455, nowConfirm: 146 },
  { name: '天津', confirmAdd: 233, confirm: 596, nowConfirm: 878 },
  { name: '安徽', confirmAdd: 595, confirm: 637, nowConfirm: 746 },
  { name: '山东', confirmAdd: 148, confirm: 201, nowConfirm: 850 },
  { name: '山西', confirmAdd: 211, confirm: 481, nowConfirm: 228 },
  { name: '广东', confirmAdd: 136, confirm: 360, nowConfirm: 191 },
  { name: '广西', confirmAdd: 387, confirm: 319, nowConfirm: 324 },
  { name: '江苏', confirmAdd: 870, confirm: 573, nowConfirm: 435 },
  { name: '江西', confirmAdd: 576, confirm: 323, nowConfirm: 124 },
  { name: '河北', confirmAdd: 405, confirm: 542, nowConfirm: 878 },
  { name: '河南', confirmAdd: 210, confirm: 550, nowConfirm: 188 },
  { name: '浙江', confirmAdd: 336, confirm: 549, nowConfirm: 764 },
  { name: '海南', confirmAdd: 758, confirm: 411, nowConfirm: 251 },
  { name: '湖北', confirmAdd: 814, confirm: 264, nowConfirm: 113 },
  { name: '湖南', confirmAdd: 872, confirm: 337, nowConfirm: 181 },
  { name: '福建', confirmAdd: 378, confirm: 749, nowConfirm: 741 },
  { name: '贵州', confirmAdd: 823, confirm: 100, nowConfirm: 603 },
  { name: '辽宁', confirmAdd: 173, confirm: 140, nowConfirm: 589 },
  { name: '陕西', confirmAdd: 546, confirm: 206, nowConfirm: 855 },
  { name: '青海', confirmAdd: 688, confirm: 614, nowConfirm: 480 },
  { name: '黑龙江', confirmAdd: 193, confirm: 220, nowConfirm: 666 },
]

// ==========================================
// ECharts 初始化工具函数
// ==========================================

function useChart(elRef: () => HTMLDivElement | null, initFn: (chart: echarts.ECharts) => void) {
  let chartInstance: echarts.ECharts | null = null
  let handleResize: (() => void) | null = null

  onMounted(async () => {
    const chinaGeoJson = await import('@/assets/geo/china.json')
    echarts.registerMap('china', chinaGeoJson.default as Parameters<typeof echarts.registerMap>[1])

    nextTick(() => {
      const el = elRef()
      if (!el) return
      chartInstance = echarts.init(el)
      initFn(chartInstance)
      handleResize = () => chartInstance?.resize()
      window.addEventListener('resize', handleResize)
    })
  })

  onUnmounted(() => {
    if (handleResize) window.removeEventListener('resize', handleResize)
    chartInstance?.dispose()
    chartInstance = null
  })
}

// ==========================================
// 图表组件
// ==========================================

// 1. 水平柱状图
const HorizontalBarChart = defineComponent({
  setup() {
    const chartRef = ref<HTMLDivElement | null>(null)
    useChart(
      () => chartRef.value,
      (chart) => {
        chart.setOption({
          title: { text: '基金投资', left: 'left', textStyle: { fontSize: 12, color: '#fff' } },
          tooltip: { trigger: 'item', formatter: '{b}: {c} 亿元' },
          grid: { left: '5%', bottom: '2%', containLabel: true },
          xAxis: {
            name: '亿元',
            type: 'value',
            min: 0,
            max: 100,
            nameTextStyle: { color: '#3690be' },
            axisLabel: { color: 'rgba(255,255,255,.8)' },
            axisLine: { lineStyle: { color: 'rgba(255,255,255,.8)' } },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
          },
          yAxis: {
            type: 'category',
            data: horizontalBarData.yAxis,
            axisLabel: { color: 'rgba(255,255,255,.8)' },
            axisLine: { lineStyle: { color: 'rgba(255,255,255,.8)' } },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
          },
          series: [{ type: 'bar', label: { show: true }, data: horizontalBarData.series }],
        })
      }
    )
    return () => h('div', { ref: chartRef, class: 'w-full h-full' })
  },
})

// 2. 漏斗图
const FunnelChart = defineComponent({
  setup() {
    const chartRef = ref<HTMLDivElement | null>(null)
    useChart(
      () => chartRef.value,
      (chart) => {
        chart.setOption({
          title: {
            text: '基金投资项目评级分析',
            left: 'left',
            textStyle: { fontSize: 12, color: '#fff' },
          },
          tooltip: { trigger: 'item', formatter: '{b} : {c}' },
          series: [
            {
              type: 'funnel',
              left: '15%',
              top: '20%',
              width: '55%',
              height: '65%',
              sort: 'ascending',
              label: { position: 'right', color: 'rgba(255,255,255,.8)' },
              data: funnelData,
            },
          ],
        })
      }
    )
    return () => h('div', { ref: chartRef, class: 'w-full h-full' })
  },
})

// 3. 饼图
const PieSourceChart = defineComponent({
  setup() {
    const chartRef = ref<HTMLDivElement | null>(null)
    useChart(
      () => chartRef.value,
      (chart) => {
        chart.setOption({
          title: {
            text: '风险监测预警-经营风险',
            left: 'center',
            top: 0,
            textStyle: { fontSize: 12, color: '#fff' },
          },
          tooltip: { trigger: 'item', formatter: '{a} <br/>{b} : {c} ({d}%)' },
          legend: {
            top: '75%',
            itemWidth: 10,
            itemHeight: 10,
            textStyle: { color: 'rgba(255,255,255,.5)' },
          },
          series: [
            {
              type: 'pie',
              radius: '50%',
              center: ['50%', '40%'],
              label: { show: false },
              data: pieSourceData,
              emphasis: {
                itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0,0,0,.5)' },
              },
            },
          ],
        })
      }
    )
    return () => h('div', { ref: chartRef, class: 'w-full h-full' })
  },
})

// 4. 玫瑰图
const PieRoseChart = defineComponent({
  setup() {
    const chartRef = ref<HTMLDivElement | null>(null)
    useChart(
      () => chartRef.value,
      (chart) => {
        chart.setOption({
          title: {
            text: '风险监测预警-负债企业分析',
            left: 'left',
            textStyle: { fontSize: 12, color: '#fff' },
          },
          tooltip: { trigger: 'item', formatter: '{a} <br/>{b} : {c} ({d}%)' },
          legend: {
            orient: 'vertical',
            top: '75%',
            itemWidth: 10,
            itemHeight: 10,
            textStyle: { color: 'rgba(255,255,255,.5)' },
          },
          series: [
            {
              type: 'pie',
              roseType: 'radius',
              radius: ['5%', '50%'],
              center: ['50%', '40%'],
              label: { show: false },
              data: pieRoseData,
              emphasis: {
                itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0,0,0,.5)' },
              },
            },
          ],
        })
      }
    )
    return () => h('div', { ref: chartRef, class: 'w-full h-full' })
  },
})

// 5. 折线图（visualMap）
const LineVisualMapChart = defineComponent({
  setup() {
    const chartRef = ref<HTMLDivElement | null>(null)
    useChart(
      () => chartRef.value,
      (chart) => {
        chart.setOption({
          title: {
            text: '股票市值实时监测',
            left: 'left',
            textStyle: { fontSize: 12, color: '#fff' },
          },
          tooltip: { trigger: 'item', formatter: '{a} <br/>{b}: {c} ({d}%)' },
          grid: { left: '3%', right: '3%', bottom: '3%', top: '25%', containLabel: true },
          xAxis: {
            name: '名称',
            type: 'category',
            data: lineVisualMapData.map((d) => d.name),
            axisLabel: { color: 'rgba(255,255,255,.8)' },
            axisLine: { lineStyle: { color: 'rgba(255,255,255,.2)' } },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
          },
          yAxis: {
            name: '亿元',
            type: 'value',
            axisLabel: { color: 'rgba(255,255,255,.8)' },
            axisLine: { lineStyle: { color: 'rgba(255,255,255,.2)' } },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
          },
          visualMap: {
            top: 'top',
            left: 'right',
            textStyle: { color: 'rgba(255,255,255,.8)' },
            pieces: [
              { gt: 0, lte: 100, color: '#FF0000' },
              { gt: 100, lte: 800, color: '#FFA500' },
              { gt: 800, lte: 900, color: '#2E8B57' },
            ],
          },
          series: [
            {
              name: '年龄分布',
              type: 'line',
              markPoint: {
                data: [
                  { type: 'max', name: 'Max' },
                  { type: 'min', name: 'Min' },
                ],
              },
              markLine: { data: [{ type: 'average', name: 'Avg' }] },
              data: lineVisualMapData.map((d) => d.value),
            },
          ],
        })
      }
    )
    return () => h('div', { ref: chartRef, class: 'w-full h-full' })
  },
})

// 6. 柱状图（ROA）
const BarROAChart = defineComponent({
  setup() {
    const chartRef = ref<HTMLDivElement | null>(null)
    useChart(
      () => chartRef.value,
      (chart) => {
        chart.setOption({
          title: { text: '决策运行监督', left: 'left', textStyle: { fontSize: 12, color: '#fff' } },
          tooltip: { trigger: 'item', formatter: '{b}: {c}' },
          grid: { left: '3%', right: '4%', bottom: '10%', top: '30%', containLabel: true },
          xAxis: {
            name: '名称',
            type: 'category',
            data: barROAData.xAxis,
            nameTextStyle: { color: 'rgba(255,255,255,.8)' },
            axisLabel: { color: 'rgba(255,255,255,.8)' },
            axisLine: { lineStyle: { color: 'rgba(255,255,255,.2)' } },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
          },
          yAxis: {
            name: '数量（个）',
            type: 'value',
            nameTextStyle: { color: 'rgba(255,255,255,.8)' },
            axisLabel: { color: 'rgba(255,255,255,.8)' },
            axisLine: { lineStyle: { color: 'rgba(255,255,255,.2)' } },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
          },
          series: [
            {
              type: 'bar',
              showBackground: true,
              backgroundStyle: { color: 'rgba(180,180,180,0.2)' },
              data: barROAData.series,
            },
          ],
        })
      }
    )
    return () => h('div', { ref: chartRef, class: 'w-full h-full' })
  },
})

// 7. 面积图
const LineAreaChart = defineComponent({
  setup() {
    const chartRef = ref<HTMLDivElement | null>(null)
    useChart(
      () => chartRef.value,
      (chart) => {
        chart.setOption({
          title: { text: '股权运作', left: 'left', textStyle: { fontSize: 12, color: '#fff' } },
          tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
          grid: { left: '3%', right: '3%', bottom: '3%', top: '25%', containLabel: true },
          xAxis: {
            type: 'category',
            boundaryGap: false,
            data: lineAreaData.xAxis,
            axisLabel: { color: 'rgba(255,255,255,.8)' },
            axisLine: { lineStyle: { color: 'rgba(255,255,255,.2)' } },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
          },
          yAxis: {
            type: 'value',
            axisLabel: { color: 'rgba(255,255,255,.8)' },
            axisLine: { lineStyle: { color: 'rgba(255,255,255,.2)' } },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
          },
          series: [{ data: lineAreaData.series, type: 'line', areaStyle: {} }],
        })
      }
    )
    return () => h('div', { ref: chartRef, class: 'w-full h-full' })
  },
})

// 8. 堆叠柱状图
const BarStackedChart = defineComponent({
  setup() {
    const chartRef = ref<HTMLDivElement | null>(null)
    useChart(
      () => chartRef.value,
      (chart) => {
        chart.setOption({
          title: {
            text: '资本监管-产权',
            left: 'left',
            textStyle: { fontSize: 12, color: '#fff' },
          },
          tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
          legend: { data: barStackedLegend, textStyle: { color: 'rgba(255,255,255,.8)' } },
          grid: { left: '3%', right: '4%', top: '35%', bottom: '10%', containLabel: true },
          xAxis: {
            type: 'value',
            axisLabel: { color: 'rgba(255,255,255,.8)' },
            axisLine: { lineStyle: { color: 'rgba(255,255,255,.2)' } },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
          },
          yAxis: {
            type: 'category',
            data: barStackedCategories,
            axisLabel: { color: 'rgba(255,255,255,.8)' },
            axisLine: { lineStyle: { color: 'rgba(255,255,255,.2)' } },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
          },
          series: barStackedLegend.map((name, i) => ({
            name,
            type: 'bar' as const,
            stack: 'total',
            label: { show: true },
            emphasis: { focus: 'series' as const },
            data: barStackedData[i],
          })),
        })
      }
    )
    return () => h('div', { ref: chartRef, class: 'w-full h-full' })
  },
})

// 9. 标记线柱状图
const BarMarkLineChart = defineComponent({
  setup() {
    const chartRef = ref<HTMLDivElement | null>(null)
    useChart(
      () => chartRef.value,
      (chart) => {
        chart.setOption({
          title: {
            text: '风险监测预警-投资风险',
            left: 'left',
            textStyle: { fontSize: 12, color: '#fff' },
          },
          tooltip: { trigger: 'item', formatter: '{a} <br/>{b}: {c} ({d}%)' },
          grid: { left: '3%', right: '15%', bottom: '3%', top: '30%', containLabel: true },
          xAxis: {
            type: 'category',
            data: barMarkLineData.map((d) => d.name),
            axisLabel: { color: 'rgba(255,255,255,.8)' },
            axisLine: { lineStyle: { color: 'rgba(255,255,255,.2)' } },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
          },
          yAxis: {
            type: 'value',
            axisLabel: { color: 'rgba(255,255,255,.8)' },
            axisLine: { lineStyle: { color: 'rgba(255,255,255,.2)' } },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
          },
          series: [
            {
              name: '年龄分布',
              type: 'bar',
              markLine: {
                silent: true,
                lineStyle: { color: 'red' },
                label: { color: 'rgba(255,255,255,.8)' },
                data: [{ yAxis: 4000 }, { yAxis: 5000 }],
              },
              data: barMarkLineData,
            },
          ],
        })
      }
    )
    return () => h('div', { ref: chartRef, class: 'w-full h-full' })
  },
})

// 10. 中国地图
const ChinaMapChart = defineComponent({
  setup() {
    const chartRef = ref<HTMLDivElement | null>(null)
    const currentSection = ref<'confirmAdd' | 'confirm' | 'nowConfirm'>('confirm')

    function getMapData(section: 'confirmAdd' | 'confirm' | 'nowConfirm') {
      return mapData.map((item) => ({ name: item.name, value: item[section] }))
    }

    useChart(
      () => chartRef.value,
      (chart) => {
        chart.setOption({
          tooltip: {
            trigger: 'item',
            formatter: (params: unknown) => {
              const p = params as { seriesName: string; name: string; value: number }
              return `${p.seriesName}<br>${p.name} : ${p.value}万`
            },
          },
          visualMap: {
            type: 'piecewise',
            splitNumber: 5,
            pieces: [
              { gt: 10000 },
              { gt: 1000, lte: 9999 },
              { gt: 500, lte: 999 },
              { gt: 100, lte: 499 },
              { gt: 10, lte: 99 },
              { gt: 1, lte: 9 },
              { lte: 0 },
            ],
            textStyle: { color: '#fff' },
            top: 'bottom',
          },
          geo: [
            {
              map: 'china',
              layoutCenter: ['50%', '50%'],
              zoom: 1,
              roam: true,
              layoutSize: '100%',
              selectedMode: 'single',
              label: { emphasis: { show: false } },
              itemStyle: {
                shadowColor: 'black',
                shadowBlur: 10,
                shadowOffsetX: 2,
                shadowOffsetY: 2,
              },
              emphasis: { itemStyle: { borderWidth: 3, borderColor: 'purple' } },
            },
          ],
          series: {
            name: '累计金额',
            type: 'map',
            coordinateSystem: 'geo',
            geoIndex: 0,
            zoom: 1.2,
            roam: true,
            data: getMapData('confirm'),
          },
        })
      }
    )

    function updateMap(section: 'confirmAdd' | 'confirm' | 'nowConfirm') {
      currentSection.value = section
      const names = { confirmAdd: '新增金额', confirm: '累计金额', nowConfirm: '现有金额' }
      chartRef.value &&
        echarts.getInstanceByDom(chartRef.value)?.setOption({
          series: { name: names[section], data: getMapData(section) },
        })
    }

    return () =>
      h('div', { class: 'w-full h-full flex flex-col' }, [
        h('div', { class: 'flex gap-2 mb-2' }, [
          h(
            'button',
            {
              class: `px-3 py-1 text-xs rounded border border-[#257dff] text-white transition-colors ${
                currentSection.value === 'confirmAdd'
                  ? 'bg-[#257dff]'
                  : 'bg-transparent hover:bg-[#257dff]/30'
              }`,
              onClick: () => updateMap('confirmAdd'),
            },
            '新增金额'
          ),
          h(
            'button',
            {
              class: `px-3 py-1 text-xs rounded border border-[#257dff] text-white transition-colors ${
                currentSection.value === 'confirm'
                  ? 'bg-[#257dff]'
                  : 'bg-transparent hover:bg-[#257dff]/30'
              }`,
              onClick: () => updateMap('confirm'),
            },
            '累计金额'
          ),
          h(
            'button',
            {
              class: `px-3 py-1 text-xs rounded border border-[#257dff] text-white transition-colors ${
                currentSection.value === 'nowConfirm'
                  ? 'bg-[#257dff]'
                  : 'bg-transparent hover:bg-[#257dff]/30'
              }`,
              onClick: () => updateMap('nowConfirm'),
            },
            '现有金额'
          ),
        ]),
        h('div', { ref: chartRef, class: 'flex-1 min-h-0' }),
      ])
  },
})

// ==========================================
// 主页面
// ==========================================

const currentTime = ref('')

let timeTimer: ReturnType<typeof setInterval> | null = null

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

onMounted(() => {
  updateTime()
  timeTimer = setInterval(updateTime, 1000)
})

onUnmounted(() => {
  if (timeTimer) clearInterval(timeTimer)
})
</script>

<template>
  <BigScreenContainer>
    <div class="w-full h-full flex flex-col relative overflow-hidden">
      <!-- 顶部标题 -->
      <BigScreenHeader title="数据可视化 - 银行监管系统" />

      <!-- 当前时间 -->
      <div class="absolute top-5 right-6 text-[#00d4ff] text-sm font-mono z-10 tracking-wider">
        {{ currentTime }}
      </div>

      <!-- 主体内容区域 -->
      <main class="flex-1 min-h-0 px-5 pb-5 flex gap-4">
        <!-- 左侧区域 -->
        <div class="w-[14%] flex flex-col gap-4">
          <!-- 基金投资 -->
          <DatavPanel title="基金投资" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <HorizontalBarChart />
            </div>
          </DatavPanel>

          <!-- 基金投资项目评级分析 -->
          <DatavPanel
            title="基金投资项目评级分析"
            :border-box="DatavBorderBox"
            class="flex-1 min-h-0"
          >
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <FunnelChart />
            </div>
          </DatavPanel>
        </div>

        <!-- 左中区域 -->
        <div class="w-[14.5%] flex flex-col gap-4">
          <!-- 风险监测预警 - 经营风险 -->
          <DatavPanel
            title="风险监测预警-经营风险"
            :border-box="DatavBorderBox"
            class="flex-1 min-h-0"
          >
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <PieSourceChart />
            </div>
          </DatavPanel>

          <!-- 风险监测预警 - 负债企业分析 -->
          <DatavPanel
            title="风险监测预警-负债企业分析"
            :border-box="DatavBorderBox"
            class="flex-1 min-h-0"
          >
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <PieRoseChart />
            </div>
          </DatavPanel>
        </div>

        <!-- 中间区域 -->
        <div class="flex-1 flex flex-col gap-4">
          <!-- 中国地图 -->
          <DatavPanel
            title="全国监管投资金额分析"
            :border-box="DatavBorderBox"
            class="flex-[2.2] min-h-0"
          >
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <ChinaMapChart />
            </div>
          </DatavPanel>

          <!-- 底部中间 -->
          <div class="flex-1 min-h-0 flex gap-4">
            <!-- 股票市值实时监测 -->
            <DatavPanel
              title="股票市值实时监测"
              :border-box="DatavBorderBox"
              class="flex-1 min-h-0"
            >
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="h-full">
                <LineVisualMapChart />
              </div>
            </DatavPanel>

            <!-- 股权运作 -->
            <DatavPanel title="股权运作" :border-box="DatavBorderBox" class="flex-1 min-h-0">
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="h-full">
                <LineAreaChart />
              </div>
            </DatavPanel>
          </div>
        </div>

        <!-- 右中区域 -->
        <div class="w-[14.5%] flex flex-col gap-4">
          <!-- 决策运行监督 -->
          <DatavPanel title="决策运行监督" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <BarROAChart />
            </div>
          </DatavPanel>

          <!-- 资本监管 - 产权 -->
          <DatavPanel title="资本监管 - 产权" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <BarStackedChart />
            </div>
          </DatavPanel>
        </div>

        <!-- 右侧区域 -->
        <div class="w-[14%] flex flex-col gap-4">
          <!-- 风险监测预警 - 投资风险 -->
          <DatavPanel
            title="风险监测预警-投资风险"
            :border-box="DatavBorderBox"
            class="flex-1 min-h-0"
          >
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <BarMarkLineChart />
            </div>
          </DatavPanel>
        </div>
      </main>
    </div>
  </BigScreenContainer>
</template>
