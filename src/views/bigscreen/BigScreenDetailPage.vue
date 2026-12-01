<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, watch, ref, provide } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { bigscreenList } from '@/config/bigscreenData'
import { bigscreenComponentMap as componentMap } from '@/config/bigscreenComponents'
import EmptyState from '@/components/layout/EmptyState.vue'
import AppButton from '@/components/common/AppButton.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import BigScreenLoading from './components/BigScreenLoading.vue'
import BigScreenLoadError from './components/BigScreenLoadError.vue'
import {
  BIGSCREEN_FIT_KEY,
  BIGSCREEN_FIT_LABELS,
  BIGSCREEN_FIT_MODES,
  type BigScreenFitMode,
} from '@/components/datav/fit'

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
      errorComponent: BigScreenLoadError,
      delay: 0,
      // chunk 加载不能无限等；15s 后进入失败态，给用户重新加载/返回的出口。
      timeout: 15_000,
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

const FIT_STORAGE_KEY = 'bigscreen-fit-mode'
const isFitMode = (value: string | null): value is BigScreenFitMode =>
  !!value && BIGSCREEN_FIT_MODES.includes(value as BigScreenFitMode)

const readStoredFitMode = (): BigScreenFitMode => {
  try {
    const saved = localStorage.getItem(FIT_STORAGE_KEY)
    return isFitMode(saved) ? saved : 'contain'
  } catch {
    return 'contain'
  }
}

// 适配策略由详情页统一提供，DatavContainer 注入后生效；
// 不支持切换的模板（自带 ScaleScreen / 响应式布局）在配置里显式关闭。
const fitMode = ref<BigScreenFitMode>(readStoredFitMode())
provide(BIGSCREEN_FIT_KEY, fitMode)

const supportsFit = computed(
  () => !isReportLayout.value && currentScreen.value?.fit !== false
)

const fitLabel = computed(() => BIGSCREEN_FIT_LABELS[fitMode.value])

function cycleFitMode() {
  const index = BIGSCREEN_FIT_MODES.indexOf(fitMode.value)
  fitMode.value = BIGSCREEN_FIT_MODES[(index + 1) % BIGSCREEN_FIT_MODES.length]
  try {
    localStorage.setItem(FIT_STORAGE_KEY, fitMode.value)
  } catch {
    // 隐私模式下 localStorage 可能不可写；不阻断演示。
  }
}

const isFullscreen = ref(false)
const fullscreenSupported = ref(false)
const rotateQuery =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(orientation: portrait) and (max-width: 768px)')
    : null
const isPortrait = ref(rotateQuery?.matches ?? false)

// 移动端大屏画布会缩得很小；提示横屏，但响应式移动大屏本身不需要。
const showRotateHint = computed(
  () =>
    isPortrait.value &&
    !isReportLayout.value &&
    screenId.value !== 'mobile-sales-dashboard'
)

function onRotateChange(event: MediaQueryListEvent) {
  isPortrait.value = event.matches
}
// 浏览器退出全屏时也会发 Esc；用短暂抑制避免同一次 Esc 同时退出全屏和返回列表。
let ignoreEscUntil = 0

function syncFullscreenState() {
  const wasFullscreen = isFullscreen.value
  isFullscreen.value = !!document.fullscreenElement
  fullscreenSupported.value = document.fullscreenEnabled

  // 全屏切换会改变视口尺寸，显式通知缩放容器重算一次。
  window.dispatchEvent(new Event('resize'))

  if (wasFullscreen && !isFullscreen.value) {
    ignoreEscUntil = Date.now() + 350
  }
}

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen()
    } else {
      await document.exitFullscreen()
    }
  } catch {
    // 浏览器拒绝全屏（权限/策略）时保持原样，不弹阻塞式错误
  }
}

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
async function handleKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return

  // 全屏状态下的第一次 Esc 只退出全屏，不返回列表。
  if (document.fullscreenElement) {
    event.preventDefault()
    try {
      await document.exitFullscreen()
    } catch {
      // 浏览器已经退出全屏时 exitFullscreen 可能 reject，忽略即可
    }
    ignoreEscUntil = Date.now() + 350
    return
  }

  // 浏览器原生退出全屏也会发 Esc；抑制窗口内不重复触发返回。
  if (Date.now() < ignoreEscUntil) return
  goBack()
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  document.addEventListener('fullscreenchange', syncFullscreenState)
  fullscreenSupported.value = document.fullscreenEnabled
  rotateQuery?.addEventListener('change', onRotateChange)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  document.removeEventListener('fullscreenchange', syncFullscreenState)
  rotateQuery?.removeEventListener('change', onRotateChange)
})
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
        <div class="bigscreen-actions">
          <button
            class="bigscreen-control bigscreen-back"
            type="button"
            title="返回列表 (Esc)"
            @click="goBack"
          >
            <AppIcon icon="ms:arrow_back" :size="16" />
            返回列表
          </button>
          <button
            v-if="supportsFit"
            class="bigscreen-control bigscreen-fit"
            type="button"
            :title="`切换适配策略，当前：${fitLabel}`"
            @click="cycleFitMode"
          >
            适配：{{ fitLabel }}
          </button>
          <button
            v-if="fullscreenSupported"
            class="bigscreen-control bigscreen-fullscreen"
            type="button"
            :title="isFullscreen ? '退出全屏' : '进入全屏'"
            @click="toggleFullscreen"
          >
            <AppIcon :icon="isFullscreen ? 'ms:fullscreen-exit' : 'ms:fullscreen'" :size="15" />
            {{ isFullscreen ? '退出全屏' : '全屏' }}
          </button>
        </div>
        <div v-if="showRotateHint" class="bigscreen-rotate-hint">
          建议横屏观看 · 大屏为 16:9 画布
        </div>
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

.bigscreen-actions {
  position: absolute;
  left: 16px;
  bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  pointer-events: auto;
}

.bigscreen-control {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.45);
  background: rgb(var(--m3-surface-container-rgb) / 0.72);
  backdrop-filter: blur(10px);
  color: rgb(var(--color-text-secondary-rgb));
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  opacity: 0.6;
  pointer-events: auto;
  transition:
    opacity 0.2s ease,
    color 0.2s ease,
    border-color 0.2s ease,
    transform 0.15s ease;
}

.bigscreen-control:hover {
  opacity: 1;
  color: rgb(var(--color-text-rgb));
  border-color: rgb(var(--color-primary-rgb) / 0.45);
}

.bigscreen-control:active {
  transform: scale(0.97);
}

.bigscreen-fit {
  font-variant-numeric: tabular-nums;
}

.bigscreen-rotate-hint {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.4);
  background: rgb(var(--m3-surface-container-rgb) / 0.72);
  backdrop-filter: blur(8px);
  color: rgb(var(--color-text-secondary-rgb));
  font-size: 11px;
  letter-spacing: 0.03em;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0.8;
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
