<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  onErrorCaptured,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  defineAsyncComponent,
} from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import ExampleToolbar from '@/components/chart-examples/ExampleToolbar.vue'
import TrustBadge from '@/components/common/TrustBadge.vue'
import TrustPanel from '@/components/chart-examples/TrustPanel.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import AppButton from '@/components/common/AppButton.vue'
import EmptyState from '@/components/layout/EmptyState.vue'
import type { ChartExample } from '@/types/chart-examples'
import { LOCAL_LIBRARY_MANIFESTS } from '@/chart-examples/manifest'
import { resolveLocalExample, type LocalExample } from '@/composables/useLocalExample'
import { theme as colorTheme } from '@/composables/useTheme'
import { EXAMPLE_TOOLBAR_ENABLED } from '@/config/features'
import { getTrust } from '@/data/trust'

// 源码弹窗内含 Shiki（highlighter 约 1.3MB），必须按需加载：
// 不在详情页静态 import，否则每次打开示例都会拉整包语法高亮。
const SourceCodeModal = defineAsyncComponent(
  () => import('@/components/chart-examples/SourceCodeModal.vue')
)

const props = defineProps<{
  library?: string
}>()

const route = useRoute()
const router = useRouter()

// 三个库（three / webgl / cesium）的详情页都是沉浸态：整页即示例，
// 左上角悬浮返回、右上角可信徽章、右下角工具条（截图 / 源码）。
// 2026-12-06 echarts/antv 示例下架后不再有非沉浸态的页头、面包屑与骨架屏。
const library = computed(() => props.library ?? (route.params.library as string) ?? 'three')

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

const example = ref<ChartExample | null>(null)
// 只有进入审计的示例才有可信记录；无记录时不渲染徽章
const trust = computed(() =>
  example.value ? getTrust(library.value, example.value.id) : undefined
)
const loading = ref(true)
const error = ref<string | null>(null)
// 与真正的加载失败分开：找不到示例应显示“未找到”+ 可行动 CTA，而不是红色“加载失败”
const notFound = ref(false)

// 本地渲染分支（组件对象只做整体替换，用 shallowRef 避免被深度代理）
const localExample = shallowRef<LocalExample | null>(null)
const localComp = computed(() => localExample.value?.component ?? null)
// 本地 SFC 在仓库内的真实路径（glob key），用于源码弹窗的文件名
const sourceFilePath = computed(() => localExample.value?.path ?? null)
// 工具条截图时从舞台里找画布
const stageEl = ref<HTMLElement | null>(null)

// 可信面板：点右上角徽章展开。徽章与面板同在 .immersive-trust 内，
// 面板用 v-if 直接显隐（不用 Transition：内嵌浏览器在后台会冻结 rAF，过渡永不结束）。
const trustOpen = ref(false)
const trustToggleEl = ref<HTMLButtonElement | null>(null)

function toggleTrust() {
  trustOpen.value = !trustOpen.value
}

/** 点击徽章与面板之外的区域关闭。capture 阶段监听：工具条按钮带 @click.stop，
 *  冒泡到不了 document；capture 让关闭先于 stop 执行（点「源码」时面板随之收起）。 */
function closeTrust(e: MouseEvent) {
  if (!(e.target instanceof Element) || !e.target.closest('.immersive-trust')) {
    trustOpen.value = false
  }
}

function onTrustKeydown(e: KeyboardEvent) {
  // 源码弹窗打开时 Esc 归弹窗处理
  if (e.key !== 'Escape' || !trustOpen.value || sourceOpen.value) return
  trustOpen.value = false
  trustToggleEl.value?.focus()
}

onMounted(() => {
  document.addEventListener('click', closeTrust, true)
  document.addEventListener('keydown', onTrustKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', closeTrust, true)
  document.removeEventListener('keydown', onTrustKeydown)
})

// 源码查看：本地 SFC 的源码文本
const sourceOpen = ref(false)
const sourceCode = computed(() => localExample.value?.source || '')
const sourceLanguage = computed(() =>
  /^\s*<template/.test(sourceCode.value) ? 'vue' : 'javascript'
)
const sourceFilename = computed(
  () => sourceFilePath.value?.split('/').pop() || `${example.value?.id ?? 'example'}.vue`
)

/** EmptyState 的 descriptionHtml 走 v-html：URL 片段是用户可构造的输入，必须转义 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const notFoundHtml = computed<string>(
  () => `示例 <code>${escapeHtml(String(route.params.id ?? ''))}</code> 不存在或已被移除。`
)

// 加载代次：快速切换示例时，慢的旧 resolveLocalExample 不得覆盖新示例的
// 状态与 document.title（last-request-wins，与 useResourceFetch 同一模式）
let loadSeq = 0

async function loadExample(id: string) {
  const seq = ++loadSeq
  loading.value = true
  error.value = null
  notFound.value = false
  // 切示例时先清空旧数据，否则加载期间会继续显示上一个示例
  example.value = null
  localExample.value = null
  try {
    if (!LOCAL_LIBRARY_MANIFESTS[library.value]) {
      // 该图表库已下线（如 echarts/antv 示例），直接 404
      notFound.value = true
      error.value = '该图表库不存在'
      return
    }
    // 三个库都是本地 SFC：manifest 里查不到或组件文件缺失，都按“未找到示例”处理
    const found = await resolveLocalExample(library.value, id)
    if (seq !== loadSeq) return
    if (found) {
      localExample.value = found
      example.value = found.example
    } else {
      notFound.value = true
    }
  } catch (e) {
    if (seq !== loadSeq) return
    error.value = e instanceof Error ? e.message : '加载示例失败'
  } finally {
    // 只有最新一次加载负责收尾；finally 里不能 return（no-unsafe-finally），
    // 过期请求用条件包裹跳过
    if (seq === loadSeq) {
      loading.value = false
      // 路由守卫只能给出静态“图表示例详情”，这里补上可检索的具体标题
      document.title = example.value
        ? `${example.value.title} - DevCanvas Dataviz`
        : notFound.value
          ? '示例不存在 - DevCanvas Dataviz'
          : '加载失败 - DevCanvas Dataviz'
    }
  }
}

function goBack() {
  // 库本身不存在时不要跳回同一个 404 路由
  const target = LOCAL_LIBRARY_MANIFESTS[library.value] ? library.value : 'three'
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

watch(
  () => route.fullPath,
  () => {
    trustOpen.value = false
  }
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
    <!-- 返回键放在状态分支之外：加载中也可能停留数秒，必须始终有一条退路；
         错误/404 由 EmptyState 自带 CTA，避免出现两个返回。 -->
    <button v-if="loading || example" class="immersive-back" title="返回列表" @click="goBack">
      <AppIcon icon="ms:arrow_back" :size="18" />
    </button>

    <!-- Loading -->
    <EmptyState v-if="loading && !example" type="loading" compact />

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

    <!-- 沉浸态：整页即示例 -->
    <div v-else-if="example" class="detail-page">
      <!-- 可信徽章固定在右上角，不遮挡画布交互；点击展开可信信息面板。
           层级压过示例自带的调试面板（lil-gui 默认 z-index 1001、tank 自己的 40）；
           源码弹窗（z-index 1000）打开时整组隐藏，避免浮层盖住弹窗遮罩。 -->
      <div
        v-if="trust"
        class="immersive-trust"
        :class="{ 'immersive-trust--hidden': sourceOpen }"
      >
        <button
          ref="trustToggleEl"
          class="immersive-trust-toggle"
          type="button"
          :aria-expanded="trustOpen"
          @click="toggleTrust"
        >
          <TrustBadge :record="trust" size="md" overlay />
        </button>
        <TrustPanel v-if="trustOpen" class="immersive-trust-panel" :record="trust" />
      </div>

      <!-- 已知坏掉的示例不能只留黑屏：给出原因与“可用的下一步” -->
      <div v-if="trust?.runtimeStatus === 'broken'" class="runtime-issue" role="status">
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

      <!-- 工具条固定在右下角：截图 / 源码 -->
      <ExampleToolbar
        v-if="EXAMPLE_TOOLBAR_ENABLED"
        :library="library"
        :example-id="example.id"
        :stage="stageEl"
        @open-source="sourceOpen = true"
      />

      <section class="detail-main">
        <div class="chart-panel">
          <div ref="stageEl" class="chart-panel__stage">
            <!-- :example：示例经 props.example.globals 拼资产根路径 -->
            <!-- 主题切换时用 key 强制重建：示例在 onMounted 里 init，实例不会响应 theme prop -->
            <component :is="localComp" v-if="localComp" :key="colorTheme" :example="example" />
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
/* 右上角徽章 + 展开的可信面板。舞台内的示例 z-index 已被层叠上下文封底
   （见 .chart-panel__stage）；lil-gui autoPlace / dat.gui 会把面板直接挂到
   body（fixed, z 1001），站点元素统一取 1100 压过它们。源码弹窗 1200
   更高，且打开时整组 display:none（见 --hidden）。 */
.immersive-trust {
  position: fixed;
  top: 16px;
  right: 18px;
  z-index: 1100;
}

.immersive-trust--hidden {
  display: none;
}

.immersive-trust-toggle {
  display: block;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  border-radius: 999px;
}

.immersive-trust-toggle:focus-visible {
  outline: 2px solid rgb(var(--color-primary-rgb) / 0.75);
  outline-offset: 2px;
}

.immersive-trust-panel {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 8px;
  width: min(360px, calc(100vw - 36px));
  box-shadow: 0 12px 32px rgb(var(--color-shadow-rgb) / 0.2);
}

.runtime-issue {
  position: fixed;
  top: 58px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1100;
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

/* 整页即示例：画布铺满视口 */
.detail-page {
  margin: 0 auto;
}

.detail-main {
  display: flex;
  flex-direction: column;
}

.chart-panel {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.chart-panel__stage {
  flex: 1;
  min-height: 0;
  position: relative;
  /* 示例画布统一在舞台居中：固定 512×512 的教程示例不再贴在左上角，
     铺满容器的 WebGLExampleScene 仍是 100%×100%，不受影响。 */
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  /* 独立层叠上下文：示例内部的所有 z-index（lil-gui 1001、个别示例 10000）
     全部封在这个 z 0 的上下文里，站点的返回钮 / 工具条 / 徽章（fixed, z 40）
     不再需要逐个追赶示例的 z 值。isolation 兜底，防后续改动破坏上下文。 */
  z-index: 0;
  isolation: isolate;
}

/* 极端尺寸的 canvas（如按 4000px 绘制的粒子示例）不撑破舞台 */
.chart-panel__stage :deep(canvas) {
  max-width: 100%;
  max-height: 100%;
}

.immersive-back {
  position: fixed;
  top: 16px;
  left: 16px;
  z-index: 1100;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  min-height: 44px;
  padding: 0;
  border: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.4);
  border-radius: 999px;
  background: rgb(var(--m3-surface-container-rgb) / 0.72);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: rgb(var(--color-text-secondary-rgb));
  cursor: pointer;
  transition:
    color 0.2s ease,
    border-color 0.2s ease,
    background 0.2s ease;
}

.immersive-back:hover {
  color: rgb(var(--color-primary-rgb));
  border-color: rgb(var(--color-primary-rgb) / 0.5);
  background: rgb(var(--m3-surface-container-highest-rgb) / 0.85);
}
</style>
