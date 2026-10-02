<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as echarts from 'echarts'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import DatavDecorations from '@/components/datav/DatavDecorations.vue'
import DatavCountTo from '@/components/datav/DatavCountTo.vue'
import { useTeaTraceData, type TraceData } from '../composables/useTeaTraceData'

defineOptions({ name: 'TeaVarietyPanel' })

const props = defineProps<{
  title: string
  data: TraceData
}>()

const { codeType, timeRange, stats, currentData, setCodeType, setTimeRange, setActiveMetric } =
  useTeaTraceData(props.data)

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null

const dateLabels = ['2019', '2020', '2021', '2022', '2023']

function createLineOption(data: number[]) {
  return {
    grid: { show: false, top: '7%', right: '3%', bottom: '20%', left: '8%' },
    xAxis: {
      type: 'category',
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#4B7EFE' } },
      axisLabel: { textStyle: { color: '#adf3e6' } },
      data: dateLabels,
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: true, lineStyle: { color: '#4B7EFE' } },
      axisLabel: { color: '#adf3e6' },
    },
    series: [
      {
        data,
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: { color: '#4B7EFE', width: 1 },
      },
    ],
  }
}

function handleResize() {
  chartInstance?.resize()
}

onMounted(() => {
  if (chartRef.value) {
    chartInstance = echarts.init(chartRef.value)
    chartInstance.setOption(createLineOption(currentData.value))
  }
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
  chartInstance = null
})

watch(currentData, (val) => {
  chartInstance?.setOption({ series: [{ data: val }] })
})

const metricColors = ['#4B7EFE', '#00FFEA', '#FEC31D']
const metrics = ['code', 'sales', 'trace'] as const
</script>

<template>
  <DatavPanel :title="title" :border-box="DatavBorderBox" type="12">
    <template #decoration>
      <DatavDecorations type="1" />
    </template>
    <div class="flex flex-col h-full">
      <!-- 码类型切换 -->
      <div class="flex items-center justify-between px-4 mb-2">
        <div class="flex gap-1 bg-[rgba(75,126,254,0.16)] rounded-[17px] p-[2px]">
          <button
            class="px-3 py-1 rounded-[17px] text-[17px] cursor-pointer transition-colors"
            :class="
              codeType === 'enterprise'
                ? 'bg-[#4b7efe] text-white'
                : 'text-white hover:text-[#4b7efe]'
            "
            @click="setCodeType('enterprise')"
          >
            企业码
          </button>
          <button
            class="px-3 py-1 rounded-[17px] text-[17px] cursor-pointer transition-colors"
            :class="
              codeType === 'product' ? 'bg-[#4b7efe] text-white' : 'text-white hover:text-[#4b7efe]'
            "
            @click="setCodeType('product')"
          >
            农产品码
          </button>
        </div>
      </div>
      <!-- 时间切换 -->
      <div class="flex items-center justify-between px-[42px] pt-[15px]">
        <div class="flex gap-4">
          <button
            v-for="range in ['day', 'month', 'year'] as const"
            :key="range"
            class="flex items-center gap-[10px] text-[17px] text-white cursor-pointer transition-colors"
            @click="setTimeRange(range)"
          >
            <i
              class="inline-block w-[10px] h-[10px] rounded-full border border-solid border-[#244393]"
              :class="timeRange === range ? 'bg-[#4b7efe]' : ''"
            />
            {{ range === 'day' ? '日' : range === 'month' ? '月' : '年' }}
          </button>
        </div>
        <button
          class="w-[112px] h-[17px] bg-[linear-gradient(90deg,#1a5276,#2980b9)] bg-cover bg-no-repeat border-none cursor-pointer"
        />
      </div>
      <!-- 指标统计 -->
      <div class="flex justify-between px-[28px] mt-1 mb-[13px]">
        <div
          v-for="(stat, idx) in stats"
          :key="idx"
          class="w-[195px] pb-[30px] cursor-pointer text-center"
          :class="
            stat.active
              ? 'bg-[url(\'/images/bigscreen/mainl-13.png\')] bg-no-repeat bg-bottom bg-[length:100%_18px]'
              : 'bg-[url(\'/images/bigscreen/mainl-12.png\')] bg-no-repeat bg-bottom bg-[length:100%_5px]'
          "
          @click="setActiveMetric(metrics[idx])"
        >
          <p
            class="w-full text-[15px] font-medium leading-[40px] text-center"
            :style="{ color: metricColors[idx] }"
          >
            <DatavCountTo
              :end-val="stat.value"
              :decimals="2"
              :duration="3000"
              class="text-[30px] font-medium mr-[3px]"
              :style="{ color: metricColors[idx] }"
            />
            {{ stat.unit }}
          </p>
          <h6
            class="w-full text-center text-[17px] font-normal leading-[17px]"
            :class="stat.active ? 'text-white' : 'text-[#6d7999]'"
          >
            {{ stat.label }}
          </h6>
        </div>
      </div>
      <!-- 折线图 -->
      <div ref="chartRef" class="w-full h-[131px]" />
    </div>
  </DatavPanel>
</template>
