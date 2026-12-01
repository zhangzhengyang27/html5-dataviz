<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { bigscreenList } from '@/config/bigscreenData'
import { bigscreenComponentMap as componentMap } from '@/config/bigscreenComponents'
import EmptyState from '@/components/layout/EmptyState.vue'
import AppButton from '@/components/common/AppButton.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import BigScreenLoading from './components/BigScreenLoading.vue'

defineOptions({
  name: 'BigScreenDetailPage',
})

const route = useRoute()
const router = useRouter()

// 预构建异步组件缓存，避免每次 computed 重新创建
const asyncComponents = new Map<string, ReturnType<typeof defineAsyncComponent>>()

function getAsyncComponent(id: string) {
  let comp = asyncComponents.get(id)
  if (!comp) {
    const loader = componentMap[id]
    if (!loader) return null
    // delay=0：首帧就显示深色加载壳，避免等待 chunk 期间出现白底。
    comp = defineAsyncComponent({
      loader,
      loadingComponent: BigScreenLoading,
      delay: 0,
    })
    asyncComponents.set(id, comp)
  }
  return comp
}

const screenId = computed(() => route.params.id as string)

const currentScreen = computed(() => bigscreenList.find((s) => s.id === screenId.value))

const isValidScreen = computed(() => !!currentScreen.value)

// report 布局不套 1920×1080 演示画布，交给文档流滚动。
const isReportLayout = computed(() => currentScreen.value?.layout === 'report')

// 路由 meta 只有静态“大屏详情”，按当前大屏补全标题
watch(
  screenId,
  () => {
    const screen = currentScreen.value
    document.title = screen ? `${screen.title} - DevCanvas Dataviz` : '大屏未找到 - DevCanvas Dataviz'
  },
  { immediate: true }
)

const currentScreenComponent = computed(() => {
  if (!isValidScreen.value) return null
  return getAsyncComponent(screenId.value)
})

function goBack() {
  router.push({ name: 'BigScreenList' })
}

// 大屏页会隐藏全局头部；必须自己提供出口。Esc 是演示/全屏场景的通用退出键。
function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') goBack()
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <div
    class="bigscreen-detail"
    :class="{ 'bigscreen-detail--report': isReportLayout }"
    :data-layout="isReportLayout ? 'report' : 'screen'"
  >
    <!--
      退出入口必须脱离模板的缩放/层叠上下文，否则会被 demo0 图表这类
      自带高 z-index 的模板盖住。Teleport 到 body + 顶层 overlay 是这里的契约。
    -->
    <Teleport to="body">
      <div class="bigscreen-overlay">
        <button class="bigscreen-back" type="button" title="返回列表 (Esc)" @click="goBack">
          <AppIcon icon="ms:arrow_back" :size="16" />
          返回列表
        </button>
        <span v-if="isReportLayout" class="bigscreen-mode-hint">长报表模式 · 可滚动</span>
      </div>
    </Teleport>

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

<style scoped>
.bigscreen-detail {
  position: relative;
  width: 100%;
  height: 100vh;
  height: 100dvh; /* 移动端地址栏收起/展开时不跳动 */
  overflow: hidden;
  /* 大屏首帧先铺深色，避免异步 chunk / 地图数据未到时露出页面浅色底 */
  background: #03050c;
}

/*
  report-dashboard 是 1793px 的长报表，不是 1920×1080 演示画布。
  这里不在高度上裁切，让文档流正常滚动；返回按钮仍由固定 overlay 提供。
*/
.bigscreen-detail--report {
  height: auto;
  min-height: 100dvh;
  overflow: visible;
  background: #e5e7eb;
}

.bigscreen-overlay {
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  pointer-events: none;
}

.bigscreen-back {
  position: absolute;
  left: 16px;
  bottom: 16px;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.45);
  background: rgb(var(--m3-surface-container-rgb) / 0.72);
  backdrop-filter: blur(10px);
  color: rgb(var(--color-text-secondary-rgb));
  font-size: 12px;
  cursor: pointer;
  opacity: 0.55;
  pointer-events: auto;
  transition:
    opacity 0.2s ease,
    color 0.2s ease,
    border-color 0.2s ease,
    transform 0.15s ease;
}

.bigscreen-back:hover {
  opacity: 1;
  color: rgb(var(--color-text-rgb));
  border-color: rgb(var(--color-primary-rgb) / 0.45);
}

.bigscreen-back:active {
  transform: scale(0.97);
}

.bigscreen-mode-hint {
  position: absolute;
  right: 16px;
  bottom: 18px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.4);
  background: rgb(var(--m3-surface-container-rgb) / 0.68);
  backdrop-filter: blur(8px);
  color: rgb(var(--color-text-secondary-rgb));
  font-size: 11px;
  letter-spacing: 0.04em;
  pointer-events: none;
  opacity: 0.7;
}
</style>
