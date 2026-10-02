<!--
  报表数据可视化大屏主页面组件
  功能：展示数据可视化报表的完整页面布局
-->
<template>
  <div class="w-full min-w-[1320px] p-5 bg-gray-200 box-border">
    <!-- 加载状态 -->
    <div v-if="isLoading" class="flex items-center justify-center h-screen">
      <div class="text-center">
        <div class="text-lg text-gray-600 mb-4">数据加载中...</div>
        <div class="loading-spinner">
          <div class="spinner-ring"></div>
        </div>
      </div>
    </div>
    <!-- 错误状态 -->
    <div v-else-if="error" class="flex items-center justify-center h-screen">
      <div class="text-center">
        <div class="mb-4">
          <AppIcon icon="ms:cancel" :size="64" class="mx-auto text-red-500" />
        </div>
        <h2 class="text-xl font-medium text-gray-800 mb-2">数据加载失败</h2>
        <p class="text-gray-500 mb-2">请稍后重试或联系管理员</p>
        <p class="text-xs text-gray-400 mb-6 max-w-md px-4">{{ error.message }}</p>
        <button
          class="px-5 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
          @click="initData"
        >
          重新加载
        </button>
      </div>
    </div>
    <!-- 正常内容 -->
    <template v-else>
      <TopView />
      <SalesView />
      <BottomView />
      <MapView />
    </template>
  </div>
</template>

<script setup lang="ts">
import { initECharts } from './echartsInit'
import { useResourceFetch } from '@/composables/useResourceFetch'
import AppIcon from '@/components/common/AppIcon.vue'
import TopView from './components/TopView.vue'
import SalesView from './components/SalesView.vue'
import BottomView from './components/BottomView.vue'
import MapView from './components/MapView.vue'
import { useReportStore } from '@/stores/reportStore'

initECharts()

const reportStore = useReportStore()

const {
  loading: isLoading,
  error,
  refresh: initData,
} = useResourceFetch(async () => {
  await Promise.all([
    reportStore.loadReportData(),
    reportStore.loadWordCloudData(),
    reportStore.loadMapData(),
  ])
  return true
})
</script>

<style scoped>
.loading-spinner {
  display: inline-block;
  position: relative;
  width: 60px;
  height: 60px;
}

.spinner-ring {
  box-sizing: border-box;
  display: block;
  position: absolute;
  width: 48px;
  height: 48px;
  margin: 6px;
  border: 4px solid #e5e7eb;
  border-radius: 50%;
  border-top-color: #3b82f6;
  animation: spinner-rotate 1.2s cubic-bezier(0.5, 0, 0.5, 1) infinite;
}

@keyframes spinner-rotate {
  0% {
    transform: rotate(0deg);
  }

  100% {
    transform: rotate(360deg);
  }
}
</style>
