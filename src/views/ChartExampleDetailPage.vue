<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  onErrorCaptured,
  onBeforeUnmount,
  shallowRef,
  defineAsyncComponent,
} from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { getChartExample, ChartExampleNotFoundError } from '@/api/chart-examples'
import ChartExampleRenderer from '@/components/chart-examples/ChartExampleRenderer.vue'
import ExampleToolbar from '@/components/chart-examples/ExampleToolbar.vue'
import TrustPanel from '@/components/chart-examples/TrustPanel.vue'
import TrustBadge from '@/components/common/TrustBadge.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import AppButton from '@/components/common/AppButton.vue'
import EmptyState from '@/components/layout/EmptyState.vue'
import type { ChartExample } from '@/types/chart-examples'
import { LOCAL_LIBRARY_MANIFESTS } from '@/chart-examples/manifest'
import { resolveLocalExample, type LocalExample } from '@/composables/useLocalExample'
import { theme as colorTheme } from '@/composables/useTheme'
import { CHART_LIBRARIES } from '@/config/chartLibraries'
import { EXAMPLE_TOOLBAR_ENABLED } from '@/config/features'
import { getTrust } from '@/data/trust'
import { clearAntVPlots } from '@/chart-examples/antv/plotRegistry'

// 源码弹窗内含 Shiki（highlighter 约 1.3MB），必须按需加载：
// 不在详情页静态 import，否则每次打开示例都会拉整包语法高亮。
const SourceCodeModal = defineAsyncComponent(
  () => import('@/components/chart-examples/SourceCodeModal.vue')
)
// 确保进入示例详情页时 echarts 已加载（<v-chart> 依赖全局 echarts 实例）

const props = defineProps<{
  library?: string
}>()

const route = useRoute()
const router = useRouter()

const library = computed(() => props.library ?? (route.params.library as string) ?? 'echarts')

/** 面包屑/返回键显示真实库名，AntV 详情不再只写“图表库” */
const libraryName = computed(
  () => CHART_LIBRARIES.find((item) => item.id === library.value)?.name ?? library.value
)

/**
 * 列表入口优先用 history.back 的原目标（带上 cat/q/page），
 * 直接打开详情时退回库根路径。只在来源确实是列表时 back，
 * 避免用户从首页/搜索结果直接进来后被带回无关页面。
 */
function libraryListBackPath(target: string): string | null {
  const back = typeof window !== 'undefined' ? window.history.state?.back : null
  if (typeof back !== 'string') return null
  return back === `/charts/${target}` || back.startsWith(`/charts/${target}?`) ? back : null
}

// 沉浸态（three/webgl/cesium）：整页即示例——无页头/按钮组/源码弹窗，右下角「查看代码」
// 直链 GitHub 源文件，左上角悬浮返回。echarts/antv 详情保持现状（路由侧已 hideHeader）
const IMMERSIVE_LIBRARIES = new Set(['three', 'webgl', 'cesium'])
const immersive = computed(() => IMMERSIVE_LIBRARIES.has(library.value))
// 正常沉浸态路由会隐藏全局头部；保留这个判断只为兜底历史/手动 push 遗漏 meta 的情况，
// 让悬浮返回键始终避开 64px 头部，不会“看得见页面、点不到返回”。
const headerVisible = computed(() => !route.meta.hideHeader)

const example = ref<ChartExample | null>(null)
// 只有进入 Top 100 审计的示例才有可信记录；无记录时不渲染空面板
const trust = computed(() =>
  example.value ? getTrust(library.value, example.value.id) : undefined
)
const loading = ref(true)
const error = ref<string | null>(null)
// 与真正的加载失败分开：404 应显示“未找到”+ 可行动 CTA，而不是红色“加载失败”
const notFound = ref(false)

// 本地渲染分支（组件对象只做整体替换，用 shallowRef 避免被深度代理）
const localExample = shallowRef<LocalExample | null>(null)
const localComp = computed(() => localExample.value?.component ?? null)
// 本地 SFC 在仓库内的真实路径（glob key），用于源码弹窗的文件名
const sourceFilePath = computed(() => localExample.value?.path ?? null)
// 本地组件刷新：递增 key 强制重挂载
const renderKey = ref(0)
// 工具条需要拿到真实 DOM：stage 用来找 ECharts 实例/画布，panel 用来全屏
const stageEl = ref<HTMLElement | null>(null)
const panelEl = ref<HTMLElement | null>(null)

// 离开详情页时清掉登记表，避免 Map 持有已销毁的 G2Plot 实例
onBeforeUnmount(() => clearAntVPlots())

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

// 源码查看：本地 SFC 优先，其次 manifest 里的 componentCode；两者都没有则不显示入口
const sourceOpen = ref(false)
const sourceCode = computed(() => localExample.value?.source || example.value?.componentCode || '')
const hasSource = computed(() => !!sourceCode.value.trim())
const sourceLanguage = computed(() =>
  /^\s*<template/.test(sourceCode.value) ? 'vue' : 'javascript'
)
const sourceFilename = computed(
  () => sourceFilePath.value?.split('/').pop() || `${example.value?.id ?? 'example'}.vue`
)

const notFoundHtml = computed<string>(
  () => `示例 <code>${route.params.id}</code> 不存在或已被移除。`
)

async function loadExample(id: string) {
  loading.value = true
  error.value = null
  notFound.value = false
  // 切示例时先清空旧数据，否则加载期间会继续显示上一个示例
  example.value = null
  localExample.value = null
  renderKey.value = 0
  try {
    // 方案 B：本地 .vue 优先，避免依赖后端
    if (!LOCAL_LIBRARY_MANIFESTS[library.value]) {
      // 该图表库已下线（如 d3），直接 404，避免请求后端残留数据
      notFound.value = true
      error.value = '该图表库不存在'
      return
    }
    // AntV 实例藏在示例 SFC 内部：先装“容器→实例”登记器，再挂载示例。
    // 失败不阻断示例本身，只让工具条换数据不可用。
    if (library.value === 'antv') {
      try {
        const { installAntVPlotRegistry } = await import(
          '@/chart-examples/antv/installAntVPlotRegistry'
        )
        installAntVPlotRegistry()
      } catch {
        // 忽略：示例仍应能正常展示
      }
    }
    if (await tryLoadLocal(id)) return
    example.value = await getChartExample(id, library.value)
  } catch (e) {
    if (e instanceof ChartExampleNotFoundError) {
      notFound.value = true
    } else {
      error.value = e instanceof Error ? e.message : '加载示例失败'
    }
  } finally {
    loading.value = false
    // 路由守卫只能给出静态“图表示例详情”，这里补上可检索的具体标题
    document.title = example.value
      ? `${example.value.title} - DevCanvas Dataviz`
      : notFound.value
        ? '示例不存在 - DevCanvas Dataviz'
        : '加载失败 - DevCanvas Dataviz'
  }
}

// ── 预览操作 ───────────────────────────────────────────────────────────────
function goBack() {
  // 库本身不存在时不要跳回同一个 404 路由（/charts/d3 → 又 404）
  const target = LOCAL_LIBRARY_MANIFESTS[library.value] ? library.value : 'echarts'
  // 正常从列表点进来时 history.back 会恢复列表的 cat/q/page；直接打开详情
  // 则没有可回退的列表，退回库根路径。
  if (libraryListBackPath(target)) {
    router.back()
    return
  }
  router.push({ name: 'ChartLibrary', params: { library: target } })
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
</script>

<template>
  <div>
    <!-- 沉浸态返回键提到状态分支之外：加载中也可能停留数秒，期间没有页头，
         必须始终有一条退路；错误/404 由 EmptyState 自带 CTA，避免出现两个返回。 -->
    <button
      v-if="immersive && (loading || example)"
      class="immersive-back"
      title="返回列表"
      @click="goBack"
    >
      <AppIcon icon="ms:arrow_back" :size="18" />
    </button>

    <!-- Loading：非沉浸态用与详情同构的骨架，避免居中转圈带来的布局跳动 -->
    <div v-if="loading && !example && !immersive" class="detail-skeleton" aria-hidden="true">
      <div class="detail-skeleton__bar detail-skeleton__bar--crumb" />
      <div class="detail-skeleton__bar detail-skeleton__bar--title" />
      <div class="detail-skeleton__bar detail-skeleton__bar--meta" />
      <div class="detail-skeleton__stage" />
      <p class="detail-skeleton__hint">正在加载示例…</p>
    </div>

    <!-- 沉浸态没有页头，骨架会失去参照，保留转圈 -->
    <EmptyState v-else-if="loading && !example" type="loading" compact />

    <!-- 404 / Error State（分开措辞：404 给“未找到”，真实异常才叫加载失败） -->
    <EmptyState
      v-else-if="!loading && (error || notFound || !example)"
      :type="notFound ? 'not-found' : 'error'"
      :title="
        notFound
          ? error === '该图表库不存在'
            ? '未找到该图表库'
            : '未找到示例'
          : '加载失败'
      "
      :description="notFound ? undefined : (error ?? undefined)"
      :description-html="notFound ? notFoundHtml : undefined"
      compact
    >
      <template #action>
        <AppButton variant="primary" @click="goBack">
          <AppIcon icon="ms:arrow_back" :size="16" />
          返回图表库
        </AppButton>
      </template>
    </EmptyState>

    <!-- Detail Page -->
    <div
      v-else-if="example"
      class="detail-page"
      :class="{
        'detail-page--immersive': immersive,
        'detail-page--header-visible': immersive && headerVisible,
      }"
    >
      <!-- 沉浸态：返回键在状态分支外；可信徽章固定在右上角，不遮挡画布交互 -->
      <TrustBadge
        v-if="immersive && trust"
        class="immersive-trust"
        :record="trust"
        size="md"
        overlay
      />

      <!-- 已知坏掉的沉浸示例不能只留黑屏：给出原因与“可用的下一步” -->
      <div
        v-if="immersive && trust?.runtimeStatus === 'broken'"
        class="runtime-issue"
        role="status"
      >
        <AppIcon icon="ms:error" :size="17" />
        <div class="runtime-issue__text">
          <strong>此示例在当前设备无法正常渲染</strong>
          <span>{{ trust.notes }}</span>
        </div>
        <RouterLink
          class="runtime-issue__link"
          :to="{ name: 'ChartLibrary', params: { library }, query: { verified: '1' } }"
        >
          浏览已验证示例
          <AppIcon icon="ms:arrow_forward" :size="13" />
        </RouterLink>
      </div>

      <!-- 沉浸态：返回键在状态分支外；工具条固定在右下角，只保留截图/源码 -->
      <ExampleToolbar
        v-if="immersive && EXAMPLE_TOOLBAR_ENABLED"
        :library="library"
        :example-id="example.id"
        :title="example.title"
        :source-code="sourceCode"
        :stage="stageEl"
        :panel="panelEl"
        immersive
        @open-source="sourceOpen = true"
        @reset="renderKey += 1"
      />

      <!-- ── Header（沉浸态不渲染）────────────────────────────────── -->
      <header v-if="!immersive" class="detail-header">
        <div class="detail-top">
          <button type="button" class="detail-back" aria-label="返回图表库" @click="goBack">
            <AppIcon icon="ms:arrow_back" :size="16" />
          </button>

          <el-breadcrumb class="detail-breadcrumb" separator="/">
            <el-breadcrumb-item :to="{ path: '/' }">数据可视化</el-breadcrumb-item>
            <el-breadcrumb-item
              :to="libraryListBackPath(library) ?? { name: 'ChartLibrary', params: { library } }"
            >
              {{ libraryName }}
            </el-breadcrumb-item>
            <el-breadcrumb-item>{{ example.title }}</el-breadcrumb-item>
          </el-breadcrumb>

          <div class="detail-actions">
            <!-- 示例来自 Apache ECharts / AntV 等开源项目，出处是合规要求也是可用性信息 -->
            <a
              v-if="example.sourceUrl"
              class="source-link"
              :href="example.sourceUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              来源
              <AppIcon icon="ms:link" :size="13" />
            </a>
            <AppButton v-if="hasSource" variant="glass" size="small" @click="sourceOpen = true">
              <AppIcon icon="ms:code" :size="15" />
              查看源码
            </AppButton>
          </div>
        </div>

        <h1 class="detail-title">{{ example.title }}</h1>
        <p v-if="example.titleEn" class="detail-subtitle">{{ example.titleEn }}</p>

        <ul class="detail-meta">
          <li>{{ libraryName }}</li>
          <li v-if="example.category">{{ example.category }}</li>
          <li v-if="difficultyMeta" :class="`detail-meta--${difficultyMeta.tone}`">
            {{ difficultyMeta.label }}
          </li>
          <li v-for="tag in (example.tags ?? []).slice(0, 4)" :key="tag">#{{ tag }}</li>
        </ul>
      </header>

      <!-- 可信信息：只对已审计示例展示，避免给 1,200+ 未审计示例制造“已认证”错觉 -->
      <TrustPanel v-if="!immersive && trust" class="detail-trust" :record="trust" />

      <!-- ── Main：单列布局，预览优先 ─────────────────────────────────── -->
      <section class="detail-main">
        <!-- 实时预览（核心内容，全宽） -->
        <div ref="panelEl" class="chart-panel">
          <div
            ref="stageEl"
            class="chart-panel__stage"
            :class="`chart-panel__stage--${library}`"
          >
            <!-- :example：three 库示例经 props.example.globals 拼资产根路径（echarts/antv 组件不声明该 prop，透传无副作用） -->
            <!-- 主题切换时用 key 强制重建：示例在 onMounted 里 init，实例不会响应 theme prop -->
            <component
              :is="localComp"
              v-if="localComp"
              :key="`${renderKey}-${colorTheme}`"
              :example="example"
            />
            <ChartExampleRenderer
              v-else
              :key="`${renderKey}-${colorTheme}`"
              :example="example"
              :show-toolbar="false"
            />
            <ExampleToolbar
              v-if="EXAMPLE_TOOLBAR_ENABLED && !immersive"
              :library="library"
              :example-id="example.id"
              :title="example.title"
              :source-code="sourceCode"
              :stage="stageEl"
              :panel="panelEl"
              @open-source="sourceOpen = true"
              @reset="renderKey += 1"
            />
          </div>
        </div>
      </section>
    </div>

    <!-- 源码弹窗按需加载：highlighter chunk 只有点开时才下载 -->
    <SourceCodeModal
      v-if="sourceOpen"
      v-model:open="sourceOpen"
      :title="example?.title ?? '示例源码'"
      :code="sourceCode"
      :language="sourceLanguage"
      :filename="sourceFilename"
    />
  </div>
</template>

<style scoped>
/* 骨架屏：形状与真实详情页一致（面包屑 / 标题 / 元信息 / 画布），
   加载完成时不产生跳变；用背景位移做微光，不触发布局动画 */
.detail-skeleton {
  max-width: 1280px;
  margin: 0 auto;
  padding: 20px 24px 50px;
  box-sizing: border-box;
}

.detail-skeleton__bar,
.detail-skeleton__stage {
  background: linear-gradient(
    90deg,
    rgb(var(--color-surface-variant-rgb)) 25%,
    rgb(var(--color-surface-variant-high-rgb)) 37%,
    rgb(var(--color-surface-variant-rgb)) 63%
  );
  background-size: 400% 100%;
  animation: sk-shimmer 1.4s ease infinite;
}

.detail-skeleton__bar {
  height: 12px;
  border-radius: 4px;
  margin-bottom: 12px;
}

.detail-skeleton__bar--crumb {
  width: 220px;
  height: 10px;
}

.detail-skeleton__bar--title {
  width: min(460px, 52%);
  height: 34px;
  margin-top: 34px;
}

.detail-skeleton__bar--meta {
  width: min(300px, 40%);
  height: 10px;
  margin-top: 16px;
}

.detail-skeleton__stage {
  height: clamp(420px, 62vh, 720px);
  margin-top: 26px;
  border-radius: var(--radius-lg);
}

.detail-skeleton__hint {
  margin: 16px 0 0;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  letter-spacing: 0.06em;
  color: rgb(var(--color-text-secondary-rgb) / 0.7);
}

@keyframes sk-shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: 0 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .detail-skeleton__bar,
  .detail-skeleton__stage {
    animation: none;
  }
}

.detail-trust {
  margin-top: -6px;
}

/* 沉浸态右上角徽章：头顶有全局头部时下移，避免被 64px 导航遮住 */
.immersive-trust {
  position: fixed;
  top: 16px;
  right: 18px;
  z-index: 30;
}

.detail-page--header-visible .immersive-trust {
  top: calc(var(--header-height) + 16px);
}

.runtime-issue {
  position: fixed;
  top: 58px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 30;
  display: flex;
  align-items: center;
  gap: 10px;
  width: min(620px, calc(100vw - 32px));
  padding: 10px 12px;
  border: 1px solid rgb(224 122 114 / 0.5);
  border-radius: var(--radius-md);
  background: rgb(18 16 16 / 0.82);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  color: #f2ece2;
  box-shadow: 0 10px 30px rgb(0 0 0 / 0.28);
}

.runtime-issue > :first-child {
  color: #e07a72;
  flex-shrink: 0;
}

.runtime-issue__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.runtime-issue__text strong {
  font-size: 0.76rem;
  font-weight: 600;
}

.runtime-issue__text span {
  font-size: 0.66rem;
  line-height: 1.4;
  color: rgb(242 236 226 / 0.7);
}

.runtime-issue__link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  margin-left: auto;
  padding: 5px 8px;
  border: 1px solid rgb(242 236 226 / 0.22);
  border-radius: 999px;
  color: #f2ece2;
  font-size: 0.66rem;
  text-decoration: none;
}

.runtime-issue__link:hover {
  border-color: rgb(242 236 226 / 0.45);
}

@media (max-width: 560px) {
  .runtime-issue {
    top: 54px;
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .runtime-issue__link {
    margin-left: 27px;
  }
}

.detail-page {
  max-width: 1280px;
  margin: 0 auto;
  padding: 20px 24px 50px;
  box-sizing: border-box;
}

/* ── Header：左对齐的编辑式层级，替代原先“面包屑左 / 标题居中 / 按钮右”的三套轴 ── */
.detail-header {
  flex-shrink: 0;
  margin-bottom: 24px;
  padding-bottom: 22px;
  border-bottom: 1px solid rgb(var(--color-text-rgb) / 0.09);
}

.detail-top {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
}

.detail-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid rgb(var(--color-text-rgb) / 0.12);
  border-radius: 999px;
  background: transparent;
  color: rgb(var(--color-text-secondary-rgb));
  cursor: pointer;
  transition:
    color 0.15s ease,
    border-color 0.15s ease,
    background-color 0.15s ease;
}

.detail-back:hover {
  color: rgb(var(--color-primary-rgb));
  border-color: rgb(var(--color-primary-rgb) / 0.45);
  background: rgb(var(--color-primary-rgb) / 0.07);
}

.detail-breadcrumb {
  min-width: 0;
  margin-bottom: 0;
}

.detail-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.source-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgb(var(--color-text-secondary-rgb));
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition:
    color 0.15s ease,
    border-color 0.15s ease;
}

.source-link:hover {
  color: rgb(var(--color-primary-rgb));
  border-bottom-color: rgb(var(--color-primary-rgb) / 0.5);
}

.detail-title {
  margin: 26px 0 0;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 3.2vw, 2.6rem);
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.12;
  color: rgb(var(--color-text-rgb));
}

.detail-subtitle {
  margin: 8px 0 0;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  letter-spacing: 0.04em;
  color: rgb(var(--color-text-secondary-rgb) / 0.75);
}

.detail-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: rgb(var(--color-text-secondary-rgb));
}

.detail-meta li + li::before {
  content: '·';
  margin: 0 8px;
  color: rgb(var(--color-text-secondary-rgb) / 0.5);
}

.detail-meta--success {
  color: rgb(var(--color-success-rgb));
}

.detail-meta--error {
  color: rgb(var(--color-error-rgb));
}

.detail-meta--primary {
  color: rgb(var(--color-primary-rgb));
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

.immersive-back {
  position: fixed;
  z-index: 30;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  height: 44px;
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
  width: 44px;
}

/* 兜底：路由 meta 缺失、全局头部仍渲染时，返回键让到头部下方 */
.detail-page--header-visible .immersive-back {
  top: calc(var(--header-height, 64px) + 16px);
}

.immersive-back:hover {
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
  /* 移动端面包屑占两行且价值低，让位给标题与操作 */
  .detail-breadcrumb {
    display: none;
  }

  .detail-top {
    grid-template-columns: auto 1fr;
    row-gap: 12px;
  }

  .detail-actions {
    grid-column: 1 / -1;
    justify-self: start;
  }

  .detail-title {
    font-size: 1.6rem;
  }

  .chart-panel {
    height: clamp(320px, 55vh, 520px);
  }
}
</style>
