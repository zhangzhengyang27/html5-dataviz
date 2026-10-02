<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import BigScreenContainer from '../components/BigScreenContainer.vue'
import BigScreenHeader from '../components/BigScreenHeader.vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import DatavDecorations from '@/components/datav/DatavDecorations.vue'

import TopInspectionUnitChart from './components/TopInspectionUnitChart.vue'
import InspectionConclusionChart from './components/InspectionConclusionChart.vue'
import MapChart from './components/MapChart.vue'
import OverallConclusionChart from './components/OverallConclusionChart.vue'
import VesselTypeChart from './components/VesselTypeChart.vue'
import ManufacturerAnalysisChart from './components/ManufacturerAnalysisChart.vue'
import DateTrendChart from './components/DateTrendChart.vue'
import HeatmapChart from './components/HeatmapChart.vue'
import DeviceStatsChart from './components/DeviceStatsChart.vue'

defineOptions({ name: 'PressureVesselPage' })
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
    <div class="w-full h-full flex flex-col relative overflow-hidden">
      <!-- 顶部标题 -->
      <BigScreenHeader title="压力容器监管大屏" />

      <!-- 当前时间 -->
      <div class="absolute top-5 right-6 text-[#00d4ff] text-sm font-mono z-10 tracking-wider">
        {{ currentTime }}
      </div>

      <!-- 主体内容区域 -->
      <main class="flex-1 min-h-0 px-5 pb-5 flex gap-4">
        <!-- 左侧区域 -->
        <div class="w-[24%] flex flex-col gap-4">
          <!-- 检验报告数据量前 5 名特检单位统计 -->
          <DatavPanel
            title="检验报告数据量前 5 名特检单位统计"
            :border-box="DatavBorderBox"
            class="flex-1 min-h-0"
          >
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <TopInspectionUnitChart />
            </div>
          </DatavPanel>

          <!-- 各检验单位的检验结论统计 -->
          <DatavPanel
            title="各检验单位的检验结论统计"
            :border-box="DatavBorderBox"
            class="flex-1 min-h-0"
          >
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <InspectionConclusionChart />
            </div>
          </DatavPanel>
        </div>

        <!-- 中间区域 -->
        <div class="flex-1 flex flex-col gap-4">
          <!-- 地图 -->
          <DatavPanel
            title="使用单位地址所属城市检验报告数量分布"
            :border-box="DatavBorderBox"
            class="flex-[2.2] min-h-0"
          >
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <MapChart />
            </div>
          </DatavPanel>

          <!-- 底部中间区域 -->
          <div class="flex-1 min-h-0 flex gap-4">
            <!-- 制造日期、检验日期趋势分析 -->
            <DatavPanel
              title="制造日期、检验日期趋势分析"
              :border-box="DatavBorderBox"
              class="flex-1 min-h-0"
            >
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="h-full">
                <DateTrendChart />
              </div>
            </DatavPanel>

            <!-- 检验类别的检验结论热力分布 -->
            <DatavPanel
              title="检验类别的检验结论热力分布"
              :border-box="DatavBorderBox"
              class="flex-1 min-h-0"
            >
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="h-full">
                <HeatmapChart />
              </div>
            </DatavPanel>
          </div>
        </div>

        <!-- 右侧区域 -->
        <div class="w-[24%] flex flex-col gap-4">
          <!-- 总体检验结论统计 -->
          <DatavPanel title="总体检验结论统计" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <OverallConclusionChart />
            </div>
          </DatavPanel>

          <!-- 各容器种类的检验结论统计 -->
          <DatavPanel
            title="各容器种类的检验结论统计"
            :border-box="DatavBorderBox"
            class="flex-1 min-h-0"
          >
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <VesselTypeChart />
            </div>
          </DatavPanel>
        </div>
      </main>

      <!-- 底部区域 -->
      <footer class="h-[30%] shrink-0 px-5 pb-5 flex gap-4">
        <!-- 制造单位与检验结论情况分析 -->
        <div class="w-[24%] h-full">
          <DatavPanel
            title="制造单位与检验结论情况分析"
            :border-box="DatavBorderBox"
            class="h-full"
          >
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <ManufacturerAnalysisChart />
            </div>
          </DatavPanel>
        </div>

        <!-- 设备新增、报废统计 -->
        <div class="flex-1 h-full">
          <DatavPanel title="设备新增、报废统计" :border-box="DatavBorderBox" class="h-full">
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <DeviceStatsChart />
            </div>
          </DatavPanel>
        </div>
      </footer>
    </div>
  </BigScreenContainer>
</template>
