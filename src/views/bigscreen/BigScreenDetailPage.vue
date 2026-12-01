<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { bigscreenList } from '@/config/bigscreenData'
import { bigscreenComponentMap as componentMap } from '@/config/bigscreenComponents'
import EmptyState from '@/components/layout/EmptyState.vue'
import AppButton from '@/components/common/AppButton.vue'
import AppIcon from '@/components/common/AppIcon.vue'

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
    comp = defineAsyncComponent(loader)
    asyncComponents.set(id, comp)
  }
  return comp
}

const screenId = computed(() => route.params.id as string)

const isValidScreen = computed(() => bigscreenList.some((s) => s.id === screenId.value))

// 路由 meta 只有静态“大屏详情”，按当前大屏补全标题
watch(
  screenId,
  (id) => {
    const screen = bigscreenList.find((s) => s.id === id)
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
  <div class="bigscreen-detail">
    <button class="bigscreen-back" type="button" title="返回列表 (Esc)" @click="goBack">
      <AppIcon icon="ms:arrow_back" :size="16" />
      返回列表
    </button>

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
  background: rgb(var(--color-background-rgb));
}

.bigscreen-back {
  position: fixed;
  left: 16px;
  bottom: 16px;
  z-index: 60; /* 高于大屏内部面板，低于全屏提示层 */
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
</style>
