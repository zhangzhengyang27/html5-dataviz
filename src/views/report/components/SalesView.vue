<template>
  <div class="mt-5">
    <div class="bg-white rounded shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      <div class="relative flex border-b border-gray-200">
        <div class="w-full h-[50px] leading-[50px] flex items-center">
          <button
            v-for="item in menuItems"
            :key="item.index"
            class="mx-5 h-full text-sm transition-colors relative"
            :class="
              activeIndex === item.index
                ? 'text-blue-500 font-medium'
                : 'text-gray-600 hover:text-gray-900'
            "
            @click="onMenuSelect(item.index)"
          >
            {{ item.label }}
            <span
              v-if="activeIndex === item.index"
              class="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500"
            />
          </button>
        </div>
        <div class="absolute top-0 right-5 h-[50px] flex items-center justify-end">
          <div class="inline-flex rounded border border-gray-300 overflow-hidden opacity-60">
            <button
              v-for="option in timeOptions"
              :key="option"
              class="px-3 py-1 text-xs transition-colors"
              :class="radioSelect === option ? 'bg-blue-500 text-white' : 'bg-white text-gray-700'"
              disabled
            >
              {{ option }}
            </button>
          </div>
        </div>
      </div>
      <div class="p-5">
        <div class="flex h-[270px]">
          <div class="w-[70%] h-full">
            <v-chart :option="chartOption" autoresize />
          </div>
          <div class="flex-1 w-full h-full overflow-hidden px-4">
            <div class="mt-5 mb-3 text-xs text-gray-500 font-medium">排行榜</div>
            <div class="space-y-0">
              <div
                v-for="item in rankData"
                :key="item.no"
                class="flex items-center justify-between py-2.5 pr-5 border-b border-gray-100 last:border-b-0"
              >
                <div class="flex items-center flex-1 min-w-0">
                  <div
                    :class="[
                      'flex items-center justify-center w-5 h-5 mr-2.5 text-xs',
                      +item.no <= 3
                        ? 'bg-black text-white font-medium rounded-full'
                        : 'text-gray-500',
                    ]"
                  >
                    {{ item.no }}
                  </div>
                  <div class="text-xs text-gray-800 truncate flex-1">{{ item.name }}</div>
                </div>
                <div class="text-xs text-gray-800 font-medium ml-2.5 whitespace-nowrap">
                  {{ formatMoney(item.money) }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<!--
  销售额视图组件
  功能：展示销售额/访问量的年度趋势图表和排行榜
-->
<script setup>
import { ref, watch, computed } from 'vue'
import { useReportStore } from '@/stores/reportStore'
import { formatMoney } from '@/utils/datav-utils'

const reportStore = useReportStore()

const activeIndex = ref('1')
const radioSelect = ref('今年')
const chartOption = ref({})

const menuItems = [
  { index: '1', label: '销售额' },
  { index: '2', label: '访问量' },
]
const timeOptions = ['今日', '本周', '本月', '今年']

const rankData = computed(() => {
  const data = reportStore.reportData || {}
  const ranks = activeIndex.value === '1' ? data.orderRank || [] : data.userRank || []
  return ranks.slice(0, 5)
})

const orderFullYear = computed(() => reportStore.reportData?.orderFullYear || [])
const orderFullYearAxis = computed(() => reportStore.reportData?.orderFullYearAxis || [])
const userFullYear = computed(() => reportStore.reportData?.userFullYear || [])
const userFullYearAxis = computed(() => reportStore.reportData?.userFullYearAxis || [])

const CHART_CONFIG = {
  color: ['#3398DB'],
  grid: {
    top: 50,
    left: 60,
    right: 60,
    bottom: 30,
  },
  barWidth: '35%',
}

const renderChart = (data, axis, title) => {
  if (!data?.length || !axis?.length) return

  chartOption.value = {
    title: {
      text: title,
      textStyle: {
        fontSize: 12,
        color: '#666',
      },
      left: 25,
      top: 0,
    },
    xAxis: {
      type: 'category',
      data: axis,
      axisTick: {
        alignWithLabel: true,
        lineStyle: {
          color: '#999',
        },
      },
      axisLine: {
        lineStyle: {
          color: '#999',
        },
      },
      axisLabel: {
        color: '#333',
      },
    },
    yAxis: {
      axisLine: {
        show: false,
      },
      axisTick: {
        show: false,
      },
      splitLine: {
        lineStyle: {
          type: 'dotted',
          color: '#eee',
        },
      },
    },
    series: [
      {
        type: 'bar',
        barWidth: CHART_CONFIG.barWidth,
        data,
      },
    ],
    color: CHART_CONFIG.color,
    grid: CHART_CONFIG.grid,
  }
}

watch(
  orderFullYear,
  (newFullYear) => {
    if (newFullYear?.length && activeIndex.value === '1') {
      renderChart(newFullYear, orderFullYearAxis.value, '年度销售额')
    }
  },
  { immediate: true }
)

watch(
  userFullYear,
  (newFullYear) => {
    if (newFullYear?.length && activeIndex.value === '2') {
      renderChart(newFullYear, userFullYearAxis.value, '年度用户访问量')
    }
  },
  { immediate: true }
)

const onMenuSelect = (index) => {
  activeIndex.value = index
  if (index === '1') {
    renderChart(orderFullYear.value, orderFullYearAxis.value, '年度销售额')
  } else {
    renderChart(userFullYear.value, userFullYearAxis.value, '年度用户访问量')
  }
}
</script>
