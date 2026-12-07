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

// ── 全屏（Task 4 填充 toggleFullscreen；进入请求在此任务已就位）──
async function requestFullscreenOnEntry() {
  try {
    await document.documentElement.requestFullscreen()
  } catch {
    // 浏览器拒绝（无手势 / 策略）：静默降级为普通标签放映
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
    // 浏览器拒绝全屏（权限 / 策略）时保持原样
  }
}

// ── 键盘状态机（规格 §3.3）──
const CHEAT_HIDE_DELAY = 5000
const cheatVisible = ref(false)
let cheatTimer: number | null = null

function showCheat() {
  cheatVisible.value = true
  if (cheatTimer) window.clearTimeout(cheatTimer)
  cheatTimer = window.setTimeout(() => {
    cheatVisible.value = false
    cheatTimer = null
  }, CHEAT_HIDE_DELAY)
}

function hideCheat() {
  cheatVisible.value = false
  if (cheatTimer) {
    window.clearTimeout(cheatTimer)
    cheatTimer = null
  }
}

function navigateTo(index: number) {
  const target = bigscreenList[index]
  if (!target) return
  const queryFit = toBigScreenFitQuery(fitMode.value)
  void router.push({
    name: 'BigScreenPresent',
    params: { id: target.id },
    query: queryFit ? { fit: queryFit } : {},
  })
}

function goNext() {
  const index = screenIndex.value
  if (index >= 0 && index < bigscreenList.length - 1) navigateTo(index + 1)
}

function goPrev() {
  const index = screenIndex.value
  if (index > 0) navigateTo(index - 1)
}

async function exitToDetail() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
  } catch {
    // 已退出全屏时可能 reject，忽略
  }
  const queryFit = toBigScreenFitQuery(fitMode.value)
  await router.push({
    name: 'BigScreenDetail',
    params: { id: screenId.value },
    query: queryFit ? { fit: queryFit } : {},
  })
}

// 全屏中的第一次 Esc 只退全屏；浏览器原生退出也发 Esc，用抑制窗口防重复
let ignoreEscUntil = 0

// 原生退出全屏（不经我们的 exitFullscreen 分支）也会发 Esc，且送达时
// fullscreenElement 已为 null：监听 fullscreenchange 在全屏→窗口切换时武装
// 抑制窗口，避免同一次 Esc 连退全屏与放映（与详情页同一模式）
function onFullscreenChange() {
  if (!document.fullscreenElement) {
    ignoreEscUntil = Date.now() + 350
  }
}

async function handleKeydown(event: KeyboardEvent) {
  // 路由守卫兜底：监听器只在放映路由生效（规格 §3.3）
  if (route.name !== 'BigScreenPresent') return
  const target = event.target as HTMLElement | null
  if (
    target &&
    (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
  ) {
    return
  }

  if (event.key === '?') {
    event.preventDefault()
    if (cheatVisible.value) hideCheat()
    else showCheat()
    return
  }
  // 速查可见时，任意其它按键先收起（录屏前按一下即净屏），本次按键不再生效
  if (cheatVisible.value) {
    hideCheat()
    return
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault()
    goNext()
    return
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    goPrev()
    return
  }
  // 只有裸 F 才是放映快捷键；Ctrl/Cmd+F 交还给浏览器查找
  if (
    (event.key === 'f' || event.key === 'F') &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey
  ) {
    event.preventDefault()
    await toggleFullscreen()
    return
  }
  if (event.key === 'Escape') {
    if (document.fullscreenElement) {
      event.preventDefault()
      try {
        await document.exitFullscreen()
      } catch {
        // 已退出全屏时可能 reject
      }
      ignoreEscUntil = Date.now() + 350
      return
    }
    if (Date.now() < ignoreEscUntil) return
    event.preventDefault()
    await exitToDetail()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  // 速查浮层的「点击关闭」：任何 pointerdown 都收起（录屏前点一下即净屏）
  window.addEventListener('pointerdown', hideCheat)
  document.addEventListener('fullscreenchange', onFullscreenChange)
  void requestFullscreenOnEntry()
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('pointerdown', hideCheat)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  if (cheatTimer) window.clearTimeout(cheatTimer)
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
    <Transition name="present-cheat">
      <div v-if="cheatVisible" class="present-cheat" role="dialog" aria-label="放映快捷键">
        <p class="present-cheat__title">放映快捷键</p>
        <ul class="present-cheat__list">
          <li><kbd>→</kbd> 下一个</li>
          <li><kbd>←</kbd> 上一个</li>
          <li><kbd>F</kbd> 全屏</li>
          <li><kbd>Esc</kbd> 退出放映</li>
          <li><kbd>?</kbd> 本速查（任意键收起）</li>
        </ul>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* 放映画布：纯背景色，无任何站点 chrome。report 屏靠文档流自然滚动，
   min-height 保证长报表可向下延伸；16:9 屏自带 1920×1080 缩放画布。 */
.bigscreen-present {
  min-height: 100vh;
  background: rgb(var(--color-background-rgb));
}

/* 速查浮层：唯一的信息载体，按需出现、自动消失；不按 ? 时画面 100% 干净 */
.present-cheat {
  position: fixed;
  left: 50%;
  bottom: 10vh;
  transform: translateX(-50%);
  z-index: 1100;
  padding: 14px 18px;
  border: 1px solid rgb(var(--color-border-glass-rgb) / 0.25);
  border-radius: var(--radius-lg);
  background: rgb(var(--color-surface-rgb) / 0.96);
  box-shadow: 0 12px 32px rgb(var(--color-shadow-rgb) / 0.24);
}

.present-cheat__title {
  margin: 0 0 8px;
  font-size: 0.78rem;
  font-weight: 600;
  color: rgb(var(--color-text-rgb));
}

.present-cheat__list {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.72rem;
  color: rgb(var(--color-text-secondary-rgb));
}

.present-cheat__list kbd {
  display: inline-block;
  min-width: 20px;
  margin-right: 8px;
  padding: 1px 5px;
  border: 1px solid rgb(var(--color-border-glass-rgb) / 0.4);
  border-radius: 5px;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  text-align: center;
}

.present-cheat-enter-active,
.present-cheat-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.present-cheat-enter-from,
.present-cheat-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(6px);
}
</style>
