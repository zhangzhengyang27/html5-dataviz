<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  defineAsyncComponent,
  shallowRef,
  type Component,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getChartExample } from '@/api/chart-examples'
import ChartExampleRenderer from '@/components/chart-examples/ChartExampleRenderer.vue'
import SourcePane from '@/components/examples/SourcePane.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import AppButton from '@/components/common/AppButton.vue'
import EmptyState from '@/components/layout/EmptyState.vue'
import { toast } from '@/composables/useToast'
import type { ChartExample } from '@/types/chart-examples'
import type { CodeExample, CodeTab } from '@/types'
import { LOCAL_LIBRARY_MANIFESTS } from '@/chart-examples/manifest'
import Breadcrumb, { BreadcrumbItem } from 'xiaoye-ui/breadcrumb'
// 确保进入示例详情页时 echarts 已加载（<v-chart> 依赖全局 echarts 实例）
import '@/utils/echarts-setup'

// 本地图表示例（方案 B：直接落 .vue 文件，vite glob 导入，不经过后端）
const localModules = import.meta.glob('@/chart-examples/**/*.vue')
const localSources = import.meta.glob('@/chart-examples/**/*.vue', {
  query: '?raw',
  import: 'default',
})

const props = defineProps<{
  library?: string
}>()

const route = useRoute()
const router = useRouter()

const library = computed(() => props.library ?? (route.params.library as string) ?? 'echarts')

const example = ref<ChartExample | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const rendererRef = ref<InstanceType<typeof ChartExampleRenderer> | null>(null)

// 本地渲染分支（组件对象只做整体替换，用 shallowRef 避免被深度代理）
const localComp = shallowRef<ReturnType<typeof defineAsyncComponent> | null>(null)
const localSource = ref<string>('')
// 本地组件刷新：递增 key 强制重挂载
const renderKey = ref(0)

// 全屏
const chartPanelRef = ref<HTMLElement | null>(null)
const isFullscreen = ref(false)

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

function findLocalModule(
  id: string
): { loader: () => Promise<Component>; srcLoader: () => Promise<string> } | null {
  const file = `${id}.vue`
  // 优先精确匹配：{library}/{id}.vue（避免 chartjs/antv/apexcharts 的 xx-{id}.vue 误命中）
  for (const k of Object.keys(localModules)) {
    if (k.endsWith('/' + file)) {
      return {
        loader: localModules[k] as () => Promise<Component>,
        srcLoader: localSources[k] as () => Promise<string>,
      }
    }
  }
  // 兜底：仅当无精确匹配时才用宽松匹配（兼容历史命名）
  for (const k of Object.keys(localModules)) {
    if (k.endsWith(file)) {
      return {
        loader: localModules[k] as () => Promise<Component>,
        srcLoader: localSources[k] as () => Promise<string>,
      }
    }
  }
  return null
}

async function tryLoadLocal(id: string): Promise<boolean> {
  const libManifest = LOCAL_LIBRARY_MANIFESTS[library.value]
  if (!libManifest || !libManifest.ids.has(id)) return false
  const found = findLocalModule(id)
  if (!found) return false
  localComp.value = defineAsyncComponent(found.loader)
  localSource.value = (await found.srcLoader()) ?? ''
  const meta = libManifest.manifest.find((e) => e.id === id)
  example.value = {
    id,
    title: meta?.title ?? id,
    description: '',
    category: meta?.category ?? '',
    tags: meta?.tags ?? [],
    loaderKind: 'local',
    componentCode: localSource.value,
  } as ChartExample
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

const notFoundHtml = computed<string>(
  () => `示例 <code>${route.params.id}</code> 不存在或已被移除。`
)

const dummyExample = computed<CodeExample>(() => ({
  id: example.value?.id ?? '',
  title: example.value?.title ?? '',
  description: example.value?.description ?? '',
  category: example.value?.category ?? '',
  categorySlug: example.value?.category ?? '',
  topicSlug: 'data-visualization',
  tags: example.value?.tags ?? [],
  language: 'mixed',
  html: '',
  css: '',
  js: '',
  sourceFile: '',
  difficulty: 'intermediate',
}))

async function loadExample(id: string) {
  loading.value = true
  error.value = null
  localComp.value = null
  localSource.value = ''
  renderKey.value = 0
  try {
    // 方案 B：本地 .vue 优先，避免依赖后端
    if (!LOCAL_LIBRARY_MANIFESTS[library.value]) {
      // 该图表库已下线（如 d3），直接 404，避免请求后端残留数据
      error.value = '该图表库不存在'
      return
    }
    if (await tryLoadLocal(id)) return
    example.value = await getChartExample(id)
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

function handleCodeChange(_tab: CodeTab, code: string) {
  if (localComp.value) {
    // 本地渲染分支：仅更新源码面板显示
    localSource.value = code
    if (example.value?.componentCode !== undefined) {
      example.value = { ...example.value, componentCode: code }
    }
    return
  }
  if (!example.value) return
  if (example.value.componentCode !== undefined) {
    example.value = { ...example.value, componentCode: code }
  } else if (example.value.optionCode !== undefined) {
    example.value = { ...example.value, optionCode: code }
  } else if (example.value.initCode !== undefined) {
    example.value = { ...example.value, initCode: code }
  }
}

function handleSave() {
  // 当前后端暂无 chart example 更新接口，保存仅作用于本地预览
  toast.success('已应用修改')
}

function goBack() {
  router.push({ name: 'ChartLibrary', params: { library: library.value } })
}

function goDataViz() {
  router.push({ name: 'DataVisualization' })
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

onMounted(() => {
  document.addEventListener('fullscreenchange', syncFullscreenState)
  const id = route.params.id
  if (typeof id === 'string' && id) {
    loadExample(id)
  }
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
    <div v-else-if="example" class="detail-page">
      <!-- ── Header ─────────────────────────────────────────────── -->
      <header class="detail-header">
        <Breadcrumb class="detail-breadcrumb">
          <BreadcrumbItem href="/data-visualization" @click.prevent="goDataViz">
            <AppIcon icon="ms:query_stats" :size="14" />
            数据可视化
          </BreadcrumbItem>
          <BreadcrumbItem href="/data-visualization/charts/echarts" @click.prevent="goBack">
            {{ library === 'echarts' ? 'ECharts 图表库' : '图表库' }}
          </BreadcrumbItem>
          <BreadcrumbItem>{{ example.title }}</BreadcrumbItem>
        </Breadcrumb>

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
            <AppButton title="下载源码" @click="handleDownload">
              <AppIcon icon="ms:download" :size="16" />
            </AppButton>
            <AppButton title="全屏预览" @click="handleFullscreen">
              <AppIcon :icon="isFullscreen ? 'ms:fullscreen_exit' : 'ms:fullscreen'" :size="16" />
            </AppButton>
          </div>
        </div>
      </header>

      <!-- ── Main Split ─────────────────────────────────────────── -->
      <section class="main-split">
        <!-- 预览 -->
        <div class="split-preview">
          <div
            ref="chartPanelRef"
            class="chart-panel"
            :class="{ 'chart-panel--fullscreen': isFullscreen }"
          >
            <div class="chart-panel__head">
              <span class="chart-panel__label">
                <AppIcon icon="ms:monitoring" :size="14" />
                实时预览
              </span>
              <div class="chart-panel__actions">
                <AppButton class="panel-btn" title="刷新" @click="handlePreviewRefresh">
                  <AppIcon icon="ms:refresh" :size="15" />
                </AppButton>
                <AppButton class="panel-btn" title="下载源码" @click="handleDownload">
                  <AppIcon icon="ms:download" :size="15" />
                </AppButton>
                <AppButton class="panel-btn" title="全屏" @click="handleFullscreen">
                  <AppIcon
                    :icon="isFullscreen ? 'ms:fullscreen_exit' : 'ms:fullscreen'"
                    :size="15"
                  />
                </AppButton>
              </div>
            </div>
            <div class="chart-panel__stage">
              <component :is="localComp" v-if="localComp" :key="renderKey" />
              <ChartExampleRenderer
                v-else
                ref="rendererRef"
                :example="example"
                :show-toolbar="false"
              />
            </div>
          </div>
        </div>

        <!-- 源码 -->
        <div class="split-source">
          <div class="source-pane-wrapper">
            <SourcePane
              :example="dummyExample"
              :source-code="sourceCode"
              :source-language="sourceLanguage"
              custom-save
              @code-change="handleCodeChange"
              @save="handleSave"
            />
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.detail-page {
  max-width: 1600px;
  margin: 0 auto;
  padding: 20px 24px 50px;
  display: flex;
  flex-direction: column;
  height: calc(100vh - var(--header-height));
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

/* ── Main Split ──────────────────────────────────────────────────────────── */
.main-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  grid-template-rows: 1fr;
  gap: 20px;
  flex: 1;
  min-height: 0;
}

.split-preview,
.split-source {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.split-preview {
  min-height: 480px;
}

/* ── 图表面板 ────────────────────────────────────────────────────────────── */
.chart-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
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

.chart-panel__actions {
  display: flex;
  align-items: center;
  gap: 6px;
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

/* ── 全屏态 ──────────────────────────────────────────────────────────────── */
.chart-panel:fullscreen {
  border-radius: 0;
  border: none;
  background: rgb(var(--color-background-rgb));
}

.chart-panel:fullscreen .chart-panel__stage {
  padding: 24px;
}

/* ── 源码区 ──────────────────────────────────────────────────────────────── */
.source-pane-wrapper {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.source-pane-wrapper :deep(.source-pane-root) {
  border-radius: var(--radius-lg);
  border: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.5);
}

/* ── 响应式 ──────────────────────────────────────────────────────────────── */
@media (max-width: 1024px) {
  .main-split {
    grid-template-columns: 1fr;
    grid-template-rows: minmax(420px, 1fr) minmax(320px, 1fr);
    overflow-y: auto;
  }

  .detail-page {
    height: calc(100vh - var(--header-height));
  }
}

@media (max-width: 640px) {
  .title-row {
    grid-template-columns: auto 1fr;
  }

  .title-actions {
    display: none;
  }

  .detail-title {
    white-space: normal;
  }
}
</style>
