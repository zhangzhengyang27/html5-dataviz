<script setup lang="ts">
import { computed, defineAsyncComponent, type Component } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { bigscreenList } from '@/config/bigscreenData'
import EmptyState from '@/components/layout/EmptyState.vue'
import AppButton from '@/components/common/AppButton.vue'

defineOptions({
  name: 'BigScreenDetailPage',
})

const route = useRoute()
const router = useRouter()

// 动态 import 返回的是模块命名空间（含 .default），与 vue 的异步组件约定一致
const componentMap: Record<string, () => Promise<Component | { default: Component }>> = {
  'business-dashboard': () => import('../business/BusinessDashboardPage.vue'),
  'report-dashboard': () => import('../report/ReportDashboardPage.vue'),
  dashboard: () => import('../dashboard/DashboardPage.vue'),
  'cool-data-center': () => import('./cool-data-center/CoolDataCenterPage.vue'),
  'smart-center-stats': () => import('./smart-center-stats/SmartCenterStatsPage.vue'),
  'pressure-vessel': () => import('./pressure-vessel/PressureVesselPage.vue'),
  'police-monitor': () => import('./police-monitor/PoliceMonitorPage.vue'),
  'bank-data-viz': () => import('./bank-data-viz/BankDataVizPage.vue'),
  'fire-monitor': () => import('./fire-monitor/FireMonitorPage.vue'),
  'tea-traceability': () => import('./tea-traceability/TeaTraceabilityPage.vue'),
  'sales-analysis': () => import('./sales-analysis/SalesAnalysisPage.vue'),
  'logistics-center': () => import('./logistics-center/LogisticsCenterPage.vue'),
  'command-center': () => import('./command-center/CommandCenterPage.vue'),
  'data-analysis-template': () => import('./data-analysis-template/DataAnalysisTemplatePage.vue'),
  'nature-reserve': () => import('./nature-reserve/NatureReservePage.vue'),
  'sc-datav-demo0': () => import('./sc-datav-demo0/ScDatavDemo0Page.vue'),
  'sc-datav-demo1': () => import('./sc-datav-demo1/ScDatavDemo1Page.vue'),
  'sc-datav-demo2': () => import('./sc-datav-demo2/ScDatavDemo2Page.vue'),
  'sc-datav-demo3': () => import('./sc-datav-demo3/ScDatavDemo3Page.vue'),
  'echarts-vision': () => import('./echarts-vision/EchartsVisionPage.vue'),
  'mobile-sales-dashboard': () => import('./mobile-sales-dashboard/MobileSalesDashboardPage.vue'),
  'ioftv-bigscreen': () => import('./ioftv-screen/IoftvScreenPage.vue'),
}

// 预构建异步组件缓存，避免每次 computed 重新创建
const asyncComponents = new Map<string, ReturnType<typeof defineAsyncComponent>>()

function getAsyncComponent(id: string) {
  let comp = asyncComponents.get(id)
  if (!comp) {
    const loader = componentMap[id]
    if (!loader) return null
    comp = defineAsyncComponent(loader)
    asyncComponents.set(id, comp)
  }
  return comp
}

const screenId = computed(() => route.params.id as string)

const isValidScreen = computed(() => bigscreenList.some((s) => s.id === screenId.value))

const currentScreenComponent = computed(() => {
  if (!isValidScreen.value) return null
  return getAsyncComponent(screenId.value)
})

function goBack() {
  router.push({ name: 'BigScreenList' })
}
</script>

<template>
  <div class="w-full h-screen bg-background">
    <component :is="currentScreenComponent" v-if="currentScreenComponent" />
    <div v-else class="flex items-center justify-center h-full">
      <EmptyState type="not-found" title="大屏未找到" description="该大屏可能尚未迁移或不存在">
        <template #action>
          <AppButton variant="primary" @click="goBack">返回列表</AppButton>
        </template>
      </EmptyState>
    </div>
  </div>
</template>
