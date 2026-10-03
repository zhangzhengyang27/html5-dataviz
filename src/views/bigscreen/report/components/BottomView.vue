<template>
  <div class="flex mt-5">
    <!-- 关键词搜索 -->
    <div class="flex-1 w-1/2 box-border pr-2.5">
      <div class="bg-white rounded shadow-sm hover:shadow-md transition-shadow overflow-hidden">
        <div
          class="flex items-center h-15 box-border border-b border-gray-200 text-sm font-medium pl-5"
        >
          关键词搜索
        </div>
        <div class="flex flex-col h-113">
          <div class="flex w-full px-2.5 mt-5">
            <div class="w-1/2 px-2.5">
              <div class="text-sm text-gray-500">搜索用户数</div>
              <div class="text-[22px] text-gray-800 font-medium tracking-wide">{{ userCount }}</div>
              <div class="w-full h-12.5">
                <v-chart :option="searchUserOption" autoresize />
              </div>
            </div>
            <div class="w-1/2 px-2.5">
              <div class="text-sm text-gray-500">搜索量</div>
              <div class="text-[22px] text-gray-800 font-medium tracking-wide">
                {{ searchCount }}
              </div>
              <div class="w-full h-12.5">
                <v-chart :option="searchNumberOption" autoresize />
              </div>
            </div>
          </div>
          <div class="flex-1 mt-5 px-5 pb-5 overflow-auto">
            <table class="w-full text-sm text-left">
              <thead class="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-200">
                <tr>
                  <th class="px-3 py-2 font-medium">排名</th>
                  <th class="px-3 py-2 font-medium">关键词</th>
                  <th class="px-3 py-2 font-medium">总搜索量</th>
                  <th class="px-3 py-2 font-medium">搜索用户数</th>
                  <th class="px-3 py-2 font-medium">搜索占比</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in tableData"
                  :key="row.rank"
                  class="border-b border-gray-100 last:border-b-0 hover:bg-gray-50"
                >
                  <td class="px-3 py-2">{{ row.rank }}</td>
                  <td class="px-3 py-2">{{ row.keyword }}</td>
                  <td class="px-3 py-2">{{ row.count }}</td>
                  <td class="px-3 py-2">{{ row.users }}</td>
                  <td class="px-3 py-2">{{ row.range }}</td>
                </tr>
              </tbody>
            </table>
            <div class="flex justify-end items-center gap-2 mt-4">
              <button
                class="px-3 py-1 text-sm rounded border border-gray-300 hover:bg-gray-100 disabled:opacity-50"
                :disabled="currentPage <= 1"
                @click="onPageChange(currentPage - 1)"
              >
                上一页
              </button>
              <span class="text-sm text-gray-600">{{ currentPage }} / {{ totalPages }}</span>
              <button
                class="px-3 py-1 text-sm rounded border border-gray-300 hover:bg-gray-100 disabled:opacity-50"
                :disabled="currentPage >= totalPages"
                @click="onPageChange(currentPage + 1)"
              >
                下一页
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 分类销售排行 -->
    <div class="flex-1 w-1/2 box-border pl-2.5">
      <div class="bg-white rounded shadow-sm hover:shadow-md transition-shadow overflow-hidden">
        <div
          class="flex items-center h-15 box-border border-b border-gray-200 text-sm font-medium pl-5 pr-5"
        >
          <div class="flex-1">分类销售排行</div>
          <div class="flex-1 flex justify-end">
            <div class="inline-flex rounded border border-gray-300 overflow-hidden">
              <button
                v-for="option in categoryOptionsList"
                :key="option"
                class="px-3 py-1 text-sm transition-colors"
                :class="
                  radioSelect === option
                    ? 'bg-blue-500 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                "
                @click="onCategoryChange(option)"
              >
                {{ option }}
              </button>
            </div>
          </div>
        </div>
        <div class="flex flex-col h-113">
          <v-chart :option="categoryOptions" autoresize />
        </div>
      </div>
    </div>
  </div>
</template>

<!--
  底部视图组件
  功能：展示关键词搜索统计和分类销售排行
-->
<script setup>
import { ref, watch, computed } from 'vue'
import { useReportStore } from '@/stores/reportStore'
import { calculatePercent } from '@/utils/datav-utils'

const reportStore = useReportStore()

const PIE_CHART_COLORS = ['#8d7fec', '#5085f2', '#f8726b', '#e7e702', '#78f283', '#4bc1fc']
const PAGE_SIZE = 4
const TOP_CATEGORY_COUNT = 6

const tableData = ref([])
const totalData = ref([])
const total = ref(0)
const userCount = ref(0)
const searchCount = ref(0)
const radioSelect = ref('品类')
const currentPage = ref(1)

const categoryOptionsList = ['品类', '商品']

const wordCloud = computed(() => reportStore.wordCloudData || [])
const categoryData = computed(() => {
  const category = reportStore.reportData.category || {}
  return {
    category1: category.category1 || { data1: [], axisX: [] },
    category2: category.category2 || { data1: [], axisX: [] },
  }
})

const totalPages = computed(() => Math.ceil(total.value / PAGE_SIZE) || 1)

const categoryOptions = computed(() => {
  const { category1, category2 } = categoryData.value
  const isCategory1 = radioSelect.value === '品类'
  const currentCategory = isCategory1 ? category1 : category2

  if (!currentCategory?.data1?.length || !currentCategory?.axisX?.length) {
    return {}
  }

  const data = currentCategory.data1.slice(0, TOP_CATEGORY_COUNT)
  const axis = currentCategory.axisX.slice(0, TOP_CATEGORY_COUNT)
  const totalValue = data.reduce((sum, val) => sum + (val || 0), 0)

  const chartData = data.map((item, index) => {
    const percent = calculatePercent(item, totalValue, 2)
    return {
      legendName: axis[index] || '',
      value: item,
      percent,
      itemStyle: {
        color: PIE_CHART_COLORS[index] || PIE_CHART_COLORS[0],
      },
      name: `${axis[index]} | ${percent}`,
    }
  })

  return {
    title: [
      {
        text: `${radioSelect.value}分布`,
        textStyle: {
          fontSize: 14,
          color: '#666',
        },
        left: 20,
        top: 20,
      },
      {
        text: '累计订单量',
        subtext: totalValue,
        x: '34.5%',
        y: '42.5%',
        textStyle: {
          fontSize: 14,
          color: '#999',
        },
        subtextStyle: {
          fontSize: 28,
          color: '#333',
        },
        textAlign: 'center',
      },
    ],
    series: [
      {
        name: '品类分布',
        type: 'pie',
        data: chartData,
        label: {
          show: true,
          position: 'outside',
          formatter: (params) => params.data.legendName,
        },
        center: ['35%', '50%'],
        radius: ['45%', '60%'],
        labelLine: {
          length: 15,
          length2: 13,
          smooth: true,
          show: true,
          showAbove: true,
        },
        clockwise: false,
        itemStyle: {
          borderWidth: 4,
          borderColor: '#fff',
        },
      },
    ],
    legend: {
      type: 'scroll',
      orient: 'vertical',
      height: 250,
      left: '70%',
      top: 'middle',
      textStyle: {
        color: '#8c8c8c',
      },
    },
    tooltip: {
      trigger: 'item',
      formatter: (params) => {
        return `
          ${params.seriesName}<br />
          ${params.marker}${params.data.legendName}<br />
          数量：${params.data.value}<br />
          占比：${params.data.percent}
        `
      },
    },
  }
})

const processWordCloudData = (wordCloudData) => {
  return wordCloudData.map((item, index) => ({
    id: index + 1,
    rank: index + 1,
    keyword: item.word,
    count: item.count,
    users: item.user,
    range: calculatePercent(item.user, item.count, 2),
  }))
}

const calculateStatistics = (dataArray) => {
  return {
    userCount: dataArray.reduce((sum, item) => sum + (item.users || 0), 0),
    searchCount: dataArray.reduce((sum, item) => sum + (item.count || 0), 0),
  }
}

const renderTable = (page) => {
  currentPage.value = page
  const start = (page - 1) * PAGE_SIZE
  const end = start + PAGE_SIZE
  tableData.value = totalData.value.slice(start, end)
}

/**
 * 生成迷你折线图配置
 * @param {Array<number>} data - 折线数据
 * @param {Array<string>} axis - X 轴数据
 * @returns {Object} ECharts 配置对象
 */
const createSparklineOption = (data, axis) => {
  if (!data?.length || !axis?.length) return {}

  return {
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: axis,
    },
    yAxis: {
      show: false,
    },
    tooltip: {},
    series: [
      {
        type: 'line',
        data,
        areaStyle: {
          color: 'rgba(95,187,255,.5)',
        },
        lineStyle: {
          color: 'rgb(95,187,255)',
        },
        itemStyle: {
          opacity: 0,
        },
        smooth: true,
      },
    ],
    grid: {
      top: 0,
      left: 0,
      bottom: 0,
      right: 0,
    },
  }
}

const searchUserOption = computed(() => {
  if (!wordCloud.value?.length) return {}
  const data = wordCloud.value.map((item) => item.user || 0)
  const axis = wordCloud.value.map((item) => item.word || '')
  return createSparklineOption(data, axis)
})

const searchNumberOption = computed(() => {
  if (!wordCloud.value?.length) return {}
  const data = wordCloud.value.map((item) => item.count || 0)
  const axis = wordCloud.value.map((item) => item.word || '')
  return createSparklineOption(data, axis)
})

watch(
  wordCloud,
  (newWordCloud) => {
    if (!newWordCloud?.length) return

    const processedData = processWordCloudData(newWordCloud)
    totalData.value = processedData
    total.value = processedData.length

    const stats = calculateStatistics(processedData)
    userCount.value = stats.userCount
    searchCount.value = stats.searchCount

    renderTable(1)
  },
  { immediate: true }
)

const onCategoryChange = (type) => {
  radioSelect.value = type
}

const onPageChange = (page) => {
  if (page < 1 || page > totalPages.value) return
  renderTable(page)
}
</script>
