<template>
  <div class="top-view">
    <div class="grid grid-cols-4 gap-5">
      <div
        v-for="(card, index) in cards"
        :key="index"
        class="bg-white rounded shadow-sm hover:shadow-md transition-shadow p-5"
      >
        <CommonCard :title="card.title" :value="card.value">
          <template #default>
            <div class="h-full flex flex-col justify-center">
              <component :is="card.chartComponent" v-if="card.chartComponent" />
              <div v-else class="h-full flex flex-col justify-center gap-0.5">
                <GrowthIndicator
                  v-for="indicator in card.indicators"
                  :key="indicator.label"
                  :label="indicator.label"
                  :value="indicator.value"
                  :type="indicator.type"
                />
              </div>
            </div>
          </template>
          <template #footer>
            <component :is="card.footerComponent" v-if="card.footerComponent" />
            <template v-else>
              <span>{{ card.footerLabel }}</span>
              <span class="ml-1.5 text-gray-800 font-bold">{{ card.footerValue }}</span>
            </template>
          </template>
        </CommonCard>
      </div>
    </div>
  </div>
</template>

<!--
  顶部视图组件
  功能：展示核心业务指标卡片
-->
<script setup>
import { computed, h } from 'vue'
import VueECharts from 'vue-echarts'
import CommonCard from './CommonCard.vue'
import GrowthIndicator from './GrowthIndicator.vue'
import { useReportStore } from '@/stores/reportStore'
import { format, formatPercent } from '@/utils/datav-utils'

const reportStore = useReportStore()

const COMMON_GRID_CONFIG = {
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
}

const COMMON_AXIS_HIDDEN = {
  show: false,
}

const salesLastDay = computed(() => format(reportStore.reportData.salesLastDay || 0))
const orderToday = computed(() => format(reportStore.reportData.orderToday || 0))
const orderLastDay = computed(() => format(reportStore.reportData.orderLastDay || 0))
const orderUser = computed(() => format(reportStore.reportData.orderUser || 0))
const returnRate = computed(() => formatPercent(reportStore.reportData.returnRate || 0))
const userToday = computed(() => format(reportStore.reportData.userToday || 0))

const orderTrend = computed(() => reportStore.reportData.orderTrend || [])
const orderUserTrend = computed(() => reportStore.reportData.orderUserTrend || [])
const orderUserTrendAxis = computed(() => reportStore.reportData.orderUserTrendAxis || [])

const totalOrders = computed(() => ({
  xAxis: {
    type: 'category',
    ...COMMON_AXIS_HIDDEN,
    boundaryGap: false,
  },
  yAxis: COMMON_AXIS_HIDDEN,
  series: [
    {
      type: 'line',
      data: orderTrend.value,
      areaStyle: {
        color: 'purple',
      },
      lineStyle: {
        width: 0,
      },
      itemStyle: {
        opacity: 0,
      },
      smooth: true,
    },
  ],
  grid: COMMON_GRID_CONFIG,
}))

const todayUser = computed(() => ({
  color: ['#3398DB'],
  tooltip: {},
  series: [
    {
      name: '用户实时交易量',
      type: 'bar',
      data: orderUserTrend.value,
      barWidth: '60%',
    },
  ],
  xAxis: {
    type: 'category',
    data: orderUserTrendAxis.value,
    ...COMMON_AXIS_HIDDEN,
  },
  yAxis: COMMON_AXIS_HIDDEN,
  grid: COMMON_GRID_CONFIG,
}))

const createArrowMarker = (color = '#45c946') => ({
  type: 'custom',
  stack: '总量',
  data: [10000],
  renderItem: (params, api) => {
    const value = api.value(0)
    const endPoint = api.coord([value, 0])
    return {
      type: 'group',
      position: endPoint,
      children: [
        {
          type: 'path',
          shape: {
            d: 'M1024 255.996 511.971 767.909 0 255.996 1024 255.996z',
            x: -5,
            y: -20,
            width: 10,
            height: 10,
            layout: 'cover',
          },
          style: {
            fill: color,
          },
        },
        {
          type: 'path',
          shape: {
            d: 'M0 767.909l512.029-511.913L1024 767.909 0 767.909z',
            x: -5,
            y: 10,
            width: 10,
            height: 10,
            layout: 'cover',
          },
          style: {
            fill: color,
          },
        },
      ],
    }
  },
})

const userProgressPercent = computed(() => {
  const today = reportStore.reportData.userToday || 0
  const lastMonth = reportStore.reportData.userLastMonth || 1
  const maxValue = lastMonth * 2.5
  const percent = Math.min((today / maxValue) * 100, 100)
  return Math.round(percent * 10) / 10
})

const totalUser = computed(() => {
  const percent = userProgressPercent.value
  const validPercent = percent >= 0 && percent <= 100 ? percent : 0
  return {
    grid: COMMON_GRID_CONFIG,
    xAxis: {
      type: 'value',
      ...COMMON_AXIS_HIDDEN,
      max: 100,
    },
    yAxis: {
      type: 'category',
      ...COMMON_AXIS_HIDDEN,
    },
    series: [
      {
        name: '当前用户数',
        type: 'bar',
        stack: '总量',
        data: [validPercent],
        barWidth: 10,
        itemStyle: {
          color: '#45c946',
        },
      },
      {
        name: '剩余',
        type: 'bar',
        stack: '总量',
        data: [100 - validPercent],
        itemStyle: {
          color: '#eee',
        },
      },
      createArrowMarker(),
    ],
  }
})

const userGrowthLastDay = computed(() => reportStore.reportData.userGrowthLastDay || 0)
const userGrowthLastMonth = computed(() => reportStore.reportData.userGrowthLastMonth || 0)
const salesGrowthLastDay = computed(() => reportStore.reportData.salesGrowthLastDay || 0)
const salesGrowthLastMonth = computed(() => reportStore.reportData.salesGrowthLastMonth || 0)

const cards = computed(() => [
  {
    title: '累计销售额',
    value: orderToday.value,
    indicators: [
      { label: '日同比', value: salesGrowthLastDay.value, type: 'increase' },
      { label: '月同比', value: salesGrowthLastMonth.value, type: 'decrease' },
    ],
    footerLabel: '昨日销售额',
    footerValue: salesLastDay.value,
  },
  {
    title: '累计订单量',
    value: orderToday.value,
    chartComponent: h(VueECharts, { option: totalOrders.value, autoresize: true }),
    footerLabel: '昨日订单量',
    footerValue: orderLastDay.value,
  },
  {
    title: '今日交易用户数',
    value: orderUser.value,
    chartComponent: h(VueECharts, { option: todayUser.value, autoresize: true }),
    footerLabel: '退货率',
    footerValue: returnRate.value,
  },
  {
    title: '累计用户数',
    value: userToday.value,
    chartComponent: h(VueECharts, { option: totalUser.value, autoresize: true }),
    footerComponent: h('div', { class: 'flex items-center gap-2.5' }, [
      h(GrowthIndicator, { label: '日同比', value: userGrowthLastDay.value, type: 'increase' }),
      h(GrowthIndicator, { label: '月同比', value: userGrowthLastMonth.value, type: 'decrease' }),
    ]),
  },
])
</script>
