<script setup lang="ts">
/**
 * BigScreenPresentPage - 大屏单屏放映：绝对纯净，纯键盘操作。
 *
 * 纯净契约（规格 §3.2）：DOM 只有屏组件本体与按需速查浮层；
 * 无站点 chrome、无加载 spinner、无错误 UI；非法 id 直接回详情页。
 * 键盘绑定见规格 §3.3；全屏状态机见 §3.4。
 */
import { computed, onMounted, onUnmounted, provide, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { bigscreenList } from '@/config/bigscreenData'
import { getBigscreenAsyncComponent } from '@/config/bigscreenComponents'
import {
  BIGSCREEN_FIT_KEY,
  parseBigScreenFitMode,
  persistFitMode,
  readStoredFitMode,
  toBigScreenFitQuery,
  type BigScreenFitMode,
} from '@/components/datav/fit'

defineOptions({ name: 'BigScreenPresentPage' })

const route = useRoute()
const router = useRouter()

const screenId = computed(() => route.params.id as string)
const currentScreen = computed(() => bigscreenList.find((s) => s.id === screenId.value))
const screenIndex = computed(() => bigscreenList.findIndex((s) => s.id === screenId.value))

// 非法 id：放映页不渲染错误 UI，直接交回详情页（它有现成的未找到态）
watch(
  screenIndex,
  (index) => {
    if (index >= 0) return
    const queryFit = toBigScreenFitQuery(readStoredFitMode())
    void router.replace({
      name: 'BigScreenDetail',
      params: { id: screenId.value },
      query: queryFit ? { fit: queryFit } : {},
    })
  },
  { immediate: true }
)

// fit：URL 优先、本地偏好兜底（与详情页同一套工具），放映中无切换 UI
const initialQueryFitMode = parseBigScreenFitMode(route.query.fit)
const fitMode = ref<BigScreenFitMode>(initialQueryFitMode ?? readStoredFitMode())
if (initialQueryFitMode) persistFitMode(initialQueryFitMode)
provide(BIGSCREEN_FIT_KEY, fitMode)

watch(
  () => route.query.fit,
  (value) => {
    const next = parseBigScreenFitMode(value)
    if (!next || next === fitMode.value) return
    fitMode.value = next
    persistFitMode(next)
  }
)

// 屏组件：bare 形态（无加载壳 / 错误 UI，加载期就是纯背景色）
const screenComponent = computed(() =>
  screenIndex.value >= 0 ? getBigscreenAsyncComponent(screenId.value, 'bare') : null
)

// 标题：录屏软件的窗口标题栏也会带上
watch(
  screenId,
  () => {
    document.title = currentScreen.value
      ? `${currentScreen.value.title} · 放映 - DevCanvas Dataviz`
      : '大屏放映 - DevCanvas Dataviz'
  },
  { immediate: true }
)

// ── 全屏（Task 4 扩展）── 进入放映时借入口点击残留的用户手势请求全屏；
// 被浏览器拒绝（无手势 / 策略）则静默降级为普通标签放映。
async function requestFullscreenOnEntry() {
  try {
    await document.documentElement.requestFullscreen()
  } catch {
    // ignore
  }
}

onMounted(() => {
  void requestFullscreenOnEntry()
})

onUnmounted(() => {
  try {
    if (document.fullscreenElement) void document.exitFullscreen()
  } catch {
    // ignore
  }
})
</script>

<template>
  <div
    class="bigscreen-present"
    :data-layout="currentScreen?.layout === 'report' ? 'report' : 'screen'"
  >
    <component :is="screenComponent" v-if="screenComponent" />
  </div>
</template>

<style scoped>
/* 放映画布：纯背景色，无任何站点 chrome。report 屏靠文档流自然滚动，
   min-height 保证长报表可向下延伸；16:9 屏自带 1920×1080 缩放画布。 */
.bigscreen-present {
  min-height: 100vh;
  background: rgb(var(--color-background-rgb));
}
</style>
