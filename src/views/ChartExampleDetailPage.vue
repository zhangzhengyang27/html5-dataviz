<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  onErrorCaptured,
  shallowRef,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getChartExample } from '@/api/chart-examples'
import ChartExampleRenderer from '@/components/chart-examples/ChartExampleRenderer.vue'
import SourceCodeModal from '@/components/chart-examples/SourceCodeModal.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import AppButton from '@/components/common/AppButton.vue'
import EmptyState from '@/components/layout/EmptyState.vue'
import type { ChartExample } from '@/types/chart-examples'
import { LOCAL_LIBRARY_MANIFESTS } from '@/chart-examples/manifest'
import { githubSourceUrl } from '@/config/siteLinks'
import { resolveLocalExample, type LocalExample } from '@/composables/useLocalExample'
// 确保进入示例详情页时 echarts 已加载（<v-chart> 依赖全局 echarts 实例）

const props = defineProps<{
  library?: string
}>()

const route = useRoute()
const router = useRouter()

const library = computed(() => props.library ?? (route.params.library as string) ?? 'echarts')

// 沉浸态（three/webgl/cesium）：整页即示例——无页头/按钮组/源码弹窗，右下角「查看代码」
// 直链 GitHub 源文件，左上角悬浮返回。echarts/antv 详情保持现状（路由侧已 hideHeader）
const IMMERSIVE_LIBRARIES = new Set(['three', 'webgl', 'cesium'])
const immersive = computed(() => IMMERSIVE_LIBRARIES.has(library.value))

const example = ref<ChartExample | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const rendererRef = ref<InstanceType<typeof ChartExampleRenderer> | null>(null)

// 本地渲染分支（组件对象只做整体替换，用 shallowRef 避免被深度代理）
const localExample = shallowRef<LocalExample | null>(null)
const localComp = computed(() => localExample.value?.component ?? null)
const localSource = computed(() => localExample.value?.source ?? '')
// 本地 SFC 在仓库内的真实路径（glob key），供「查看代码」直链 GitHub
const sourceFilePath = computed(() => localExample.value?.path ?? null)
// 本地组件刷新：递增 key 强制重挂载
const renderKey = ref(0)

// 全屏
const chartPanelRef = ref<HTMLElement | null>(null)
const isFullscreen = ref(false)

// 源代码弹窗
const sourceModalOpen = ref(false)

// ── 难度元信息 ─────────────────────────────────────────────────────────────
const DIFFICULTY_META: Record<string, { label: string; tone: string }> = {
  beginner: { label: '入门', tone: 'success' },
  intermediate: { label: '进阶', tone: 'primary' },
  advanced: { label: '高级', tone: 'error' },
}

const difficultyMeta = computed(() => {
  const d = example.value?.difficulty
  if (!d) return null
  return DIFFICULTY_META[d] ?? { label: d, tone: 'default' }
})

async function tryLoadLocal(id: string): Promise<boolean> {
  const found = await resolveLocalExample(library.value, id)
  if (!found) return false
  localExample.value = found
  example.value = found.example
  return true
}

const sourceCode = computed<string>(() => {
  if (localComp.value) return localSource.value
  if (!example.value) return ''
  return example.value.componentCode ?? example.value.optionCode ?? example.value.initCode ?? ''
})

const sourceLanguage = computed<string>(() => {
  if (localComp.value) return 'vue'
  if (example.value?.componentCode) return 'vue'
  return 'javascript'
})

/** 源码面板标题栏显示的文件名 */
const sourceFilename = computed<string>(() => {
  if (!example.value) return 'source'
  return `${example.value.id}.${sourceLanguage.value === 'vue' ? 'vue' : 'js'}`
})

/** 「查看代码」跳转地址：本地 SFC 直链源文件；非本地兜底条目链到库数据 JSON */
const githubHref = computed<string>(() =>
  githubSourceUrl(sourceFilePath.value ?? `src/data/charts/${library.value}.json`)
)

const notFoundHtml = computed<string>(
  () => `示例 <code>${route.params.id}</code> 不存在或已被移除。`
)

async function loadExample(id: string) {
  loading.value = true
  error.value = null
  localExample.value = null
  renderKey.value = 0
  try {
    // 方案 B：本地 .vue 优先，避免依赖后端
    if (!LOCAL_LIBRARY_MANIFESTS[library.value]) {
      // 该图表库已下线（如 d3），直接 404，避免请求后端残留数据
      error.value = '该图表库不存在'
      return
    }
    if (await tryLoadLocal(id)) return
    example.value = await getChartExample(id, library.value)
  } catch (e) {
    error.value = e instanceof Error ? e.message : '加载示例失败'
  } finally {
    loading.value = false
  }
}

// ── 预览操作 ───────────────────────────────────────────────────────────────
function handlePreviewRefresh() {
  if (localComp.value) {
    renderKey.value++
  } else {
    rendererRef.value?.refresh()
  }
}

function handleDownload() {
  const code = sourceCode.value
  if (!code) return
  const blob = new Blob([code], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${example.value?.id || 'chart'}.vue`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

async function handleFullscreen() {
  if (!chartPanelRef.value) return
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
    } else {
      await chartPanelRef.value.requestFullscreen()
    }
  } catch {
    // 忽略全屏 API 错误（如非用户手势触发）
  }
}

function syncFullscreenState() {
  isFullscreen.value = !!document.fullscreenElement
}

function goBack() {
  router.push({ name: 'ChartLibrary', params: { library: library.value } })
}

watch(
  () => route.params.id,
  (id) => {
    if (typeof id === 'string' && id) {
      loadExample(id)
    }
  },
  { immediate: true }
)

// 本地 SFC 直挂路径没有沙箱链的错误捕获：setup/render 抛错（如残缺示例的数据引用）
// 会让整卡白屏。就地转为错误面板（详情页 EmptyState 分支对 error 有统一呈现）。
onErrorCaptured((err) => {
  if (!error.value) {
    error.value = err instanceof Error ? err.message : String(err)
  }
  return false
})

onMounted(() => {
  document.addEventListener('fullscreenchange', syncFullscreenState)
  // 首次加载由上方 watch(route.params.id, { immediate: true }) 负责，这里不重复触发
})

onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', syncFullscreenState)
})
</script>

<template>
  <div>
    <!-- Loading（首次加载，消除白屏） -->
    <EmptyState v-if="loading && !example" type="loading" compact />

    <!-- 404 / Error State -->
    <EmptyState
      v-else-if="!loading && (error || !example)"
      :type="error ? 'error' : 'not-found'"
      :title="error ? '加载失败' : '未找到示例'"
      :description="error || undefined"
      :description-html="error ? undefined : notFoundHtml"
      compact
    >
      <template #action>
        <AppButton variant="primary" @click="goBack">
          <AppIcon icon="ms:arrow_back" :size="16" />
          返回列表
        </AppButton>
      </template>
    </EmptyState>

    <!-- Detail Page -->
    <div v-else-if="example" class="detail-page" :class="{ 'detail-page--immersive': immersive }">
      <!-- ── 沉浸态悬浮控件（three/webgl）：返回 + 查看代码 ───────────── -->
      <template v-if="immersive">
        <button class="immersive-back" title="返回列表" @click="goBack">
          <AppIcon icon="ms:arrow_back" :size="18" />
        </button>
        <a
          class="immersive-code"
          :href="githubHref"
          target="_blank"
          rel="noopener noreferrer"
          title="在 GitHub 查看源码"
        >
          <AppIcon icon="ms:code" :size="16" />
          查看代码
        </a>
      </template>

      <!-- ── Header（沉浸态不渲染）────────────────────────────────── -->
      <header v-if="!immersive" class="detail-header">
        <el-breadcrumb class="detail-breadcrumb" separator="/">
          <el-breadcrumb-item :to="{ path: '/' }">
            <AppIcon icon="ms:query_stats" :size="14" />
            数据可视化
          </el-breadcrumb-item>
          <el-breadcrumb-item :to="{ name: 'ChartLibrary', params: { library: library } }">
            {{ library === 'echarts' ? 'ECharts 图表库' : '图表库' }}
          </el-breadcrumb-item>
          <el-breadcrumb-item>{{ example.title }}</el-breadcrumb-item>
        </el-breadcrumb>

        <div class="title-row">
          <AppButton variant="text" size="small" class="back-btn" @click="goBack">
            <AppIcon icon="ms:arrow_back" :size="16" />
            返回
          </AppButton>

          <div class="title-wrap">
            <h1 class="detail-title">{{ example.title }}</h1>
            <div class="meta-row">
              <span v-if="example.category" class="meta-pill meta-pill--category">
                <AppIcon icon="ms:category" :size="12" />
                {{ example.category }}
              </span>
              <span
                v-if="difficultyMeta"
                class="meta-pill"
                :class="`meta-pill--${difficultyMeta.tone}`"
              >
                {{ difficultyMeta.label }}
              </span>
              <span
                v-for="tag in (example.tags ?? []).slice(0, 4)"
                :key="tag"
                class="meta-pill meta-pill--tag"
              >
                #{{ tag }}
              </span>
            </div>
          </div>

          <div class="title-actions">
            <AppButton class="panel-btn" title="查看源代码" @click="sourceModalOpen = true">
              <AppIcon icon="ms:code" :size="16" />
            </AppButton>
            <AppButton class="panel-btn" title="刷新预览" @click="handlePreviewRefresh">
              <AppIcon icon="ms:refresh" :size="16" />
            </AppButton>
            <AppButton class="panel-btn" title="下载源码" @click="handleDownload">
              <AppIcon icon="ms:download" :size="16" />
            </AppButton>
            <AppButton class="panel-btn" title="全屏预览" @click="handleFullscreen">
              <AppIcon :icon="isFullscreen ? 'ms:fullscreen_exit' : 'ms:fullscreen'" :size="16" />
            </AppButton>
          </div>
        </div>
      </header>

      <!-- ── Main：单列布局，预览优先 ─────────────────────────────────── -->
      <section class="detail-main">
        <!-- 实时预览（核心内容，全宽） -->
        <div
          ref="chartPanelRef"
          class="chart-panel"
          :class="{ 'chart-panel--fullscreen': isFullscreen }"
        >
          <div v-if="!immersive" class="chart-panel__head">
            <span class="chart-panel__label">
              <AppIcon icon="ms:monitoring" :size="14" />
              实时预览
            </span>
          </div>
          <div class="chart-panel__stage">
            <!-- :example：three 库示例经 props.example.globals 拼资产根路径（echarts/antv 组件不声明该 prop，透传无副作用） -->
            <component :is="localComp" v-if="localComp" :key="renderKey" :example="example" />
            <ChartExampleRenderer
              v-else
              ref="rendererRef"
              :example="example"
              :show-toolbar="false"
            />
          </div>
        </div>
      </section>
    </div>

    <!-- 源代码弹窗（只读；沉浸态无入口按钮，不挂载） -->
    <SourceCodeModal
      v-if="!immersive"
      v-model:open="sourceModalOpen"
      :title="example?.title ?? ''"
      :code="sourceCode"
      :language="sourceLanguage"
      :filename="sourceFilename"
    />
  </div>
</template>

<style scoped>
.detail-page {
  max-width: 1280px;
  margin: 0 auto;
  padding: 20px 24px 50px;
  box-sizing: border-box;
}

/* ── Header ──────────────────────────────────────────────────────────────── */
.detail-header {
  flex-shrink: 0;
  margin-bottom: 20px;
}

.detail-breadcrumb {
  margin-bottom: 12px;
}

.title-row {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 16px;
}

.back-btn {
  color: rgb(var(--color-text-secondary-rgb));
  transition:
    color 0.2s ease,
    transform 0.2s ease;
}

.back-btn:hover {
  color: rgb(var(--color-primary-rgb));
  transform: translateX(-2px);
}

.title-wrap {
  min-width: 0;
  text-align: center;
}

.detail-title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: clamp(1.3rem, 2.5vw, 1.8rem);
  font-weight: 800;
  letter-spacing: -0.025em;
  line-height: 1.15;
  color: rgb(var(--color-text-rgb));
  background: linear-gradient(
    135deg,
    rgb(var(--color-text-rgb)) 0%,
    rgb(var(--color-text-rgb) / 0.85) 100%
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}

.meta-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 11px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.02em;
  line-height: 1;
  border: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.5);
  background: rgb(var(--m3-surface-container-low-rgb));
  color: rgb(var(--color-text-secondary-rgb));
}

.meta-pill--category {
  border-color: rgb(var(--color-primary-rgb) / 0.35);
  background: rgb(var(--color-primary-rgb) / 0.1);
  color: rgb(var(--color-primary-rgb));
}

.meta-pill--success {
  border-color: rgb(var(--color-success-rgb) / 0.35);
  background: rgb(var(--color-success-rgb) / 0.1);
  color: rgb(var(--color-success-rgb));
}

.meta-pill--error {
  border-color: rgb(var(--color-error-rgb) / 0.35);
  background: rgb(var(--color-error-rgb) / 0.1);
  color: rgb(var(--color-error-rgb));
}

.meta-pill--tag {
  opacity: 0.85;
}

.title-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* ── Main：单列，预览优先 ────────────────────────────────────────────────── */
.detail-main {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.split-preview {
  min-height: 480px;
}

/* ── 图表面板 ────────────────────────────────────────────────────────────── */
.chart-panel {
  display: flex;
  flex-direction: column;
  height: clamp(420px, 62vh, 720px);
  border-radius: var(--radius-lg);
  border: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.5);
  background: rgb(var(--m3-surface-container-rgb));
  overflow: hidden;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.chart-panel:hover {
  border-color: rgb(var(--m3-outline-variant-rgb) / 0.8);
  box-shadow: var(--shadow-sm);
}

.chart-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  height: 44px;
  flex-shrink: 0;
  border-bottom: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.4);
  background: rgb(var(--m3-surface-container-low-rgb));
}

.chart-panel__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.03em;
  color: rgb(var(--color-text-secondary-rgb));
}

.chart-panel__label :deep(svg) {
  color: rgb(var(--color-primary-rgb));
}

.panel-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: rgb(var(--color-text-secondary-rgb));
  transition: all 0.15s ease;
}

.panel-btn:hover {
  background: rgb(var(--m3-surface-container-highest-rgb));
  color: rgb(var(--color-text-rgb));
  border-color: rgb(var(--m3-outline-variant-rgb) / 0.6);
}

.chart-panel__stage {
  flex: 1;
  min-height: 0;
  position: relative;
  padding: 12px;
}

/* ── 沉浸态（three/webgl）：整页即示例 ──────────────────────────────────── */
.detail-page--immersive {
  max-width: none;
  padding: 0;
}

.detail-page--immersive .chart-panel {
  height: 100vh;
  border: none;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.detail-page--immersive .chart-panel:hover {
  border-color: transparent;
  box-shadow: none;
}

.detail-page--immersive .chart-panel__stage {
  padding: 0;
}

.immersive-back,
.immersive-code {
  position: fixed;
  z-index: 30;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  border-radius: 999px;
  border: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.4);
  background: rgb(var(--m3-surface-container-rgb) / 0.72);
  backdrop-filter: blur(10px);
  color: rgb(var(--color-text-secondary-rgb));
  cursor: pointer;
  transition:
    color 0.2s ease,
    border-color 0.2s ease,
    background 0.2s ease;
}

.immersive-back {
  top: 16px;
  left: 16px;
  width: 36px;
  padding: 0;
}

.immersive-code {
  right: 16px;
  bottom: 16px;
  padding: 0 14px;
  gap: 6px;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.03em;
  text-decoration: none;
}

.immersive-back:hover,
.immersive-code:hover {
  color: rgb(var(--color-primary-rgb));
  border-color: rgb(var(--color-primary-rgb) / 0.5);
  background: rgb(var(--m3-surface-container-highest-rgb) / 0.85);
}

/* ── 全屏态 ──────────────────────────────────────────────────────────────── */
.chart-panel:fullscreen {
  height: 100vh;
  width: 100vw;
  border-radius: 0;
  border: none;
  background: rgb(var(--color-background-rgb));
}

.chart-panel:fullscreen .chart-panel__stage {
  padding: 24px;
}

/* ── 响应式 ──────────────────────────────────────────────────────────────── */
@media (max-width: 640px) {
  .title-row {
    grid-template-columns: auto 1fr auto;
  }

  .detail-title {
    white-space: normal;
  }

  .chart-panel {
    height: clamp(320px, 55vh, 520px);
  }
}
</style>
