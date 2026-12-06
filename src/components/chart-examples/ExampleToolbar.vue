<script setup lang="ts">
/**
 * ExampleToolbar - 示例详情页的「最后一公里」工具条。
 *
 * 设计边界：
 *  - 数据替换支持 ECharts 与 AntV（AntV 通过 plotRegistry 拿到 changeData）；
 *    Three/WebGL/Cesium 的数据在 SFC 内部构造且无统一 changeData，只提供截图/源码。
 *  - 配色只对 ECharts 开放。
 *  - 所有操作只改运行时实例，不写回示例数据；刷新/重置即恢复。
 *  - 导出/复制失败必须显示原因，不能用一次 toast 假装成功。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from '@/components/common/AppIcon.vue'
import DataSwapDialog from './DataSwapDialog.vue'
import { theme as colorTheme } from '@/composables/useTheme'
import { track } from '@/composables/useTelemetry'
import {
  copyText,
  exportPng,
  exportSvg,
  findEchartsInstance,
  type ExportResult,
} from '@/utils/exportChart'
import { buildEchartsDataPatch, tableFromEchartsOption } from '@/utils/echartsData'
import { toCsv, type ParsedTable } from '@/utils/parseTabular'
import { waitForAntVPlot } from '@/chart-examples/antv/plotRegistry'
import { applyAntVData, tableFromAntVData } from '@/utils/antvData'

const props = defineProps<{
  library: string
  exampleId: string
  title: string
  sourceCode: string
  stage: HTMLElement | null
  panel: HTMLElement | null
  immersive?: boolean
}>()

const emit = defineEmits<{
  'open-source': []
  reset: []
}>()

const isEcharts = computed(() => props.library === 'echarts')

/** ECharts 的 async SFC 可能晚于工具条挂载；读 option 前短暂等待，避免“刚打开就点”拿不到实例。 */
async function waitForEchartsInstance() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const chart = await findEchartsInstance(props.stage)
    if (chart) return chart
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  return null
}
const isAntv = computed(() => props.library === 'antv')
// AntV 示例的 data 在 SFC 内构造，但实例已通过 plotRegistry 暴露给父级；
// 只对能拿到 changeData 的示例显示入口。
const canSwapData = computed(() => (isEcharts.value || isAntv.value) && !props.immersive)
const canPalette = computed(() => isEcharts.value && !props.immersive)
const canSvg = computed(() => isEcharts.value)

const dataOpen = ref(false)
const sampleCsv = ref('')
const exportOpen = ref(false)
const paletteOpen = ref(false)
const busy = ref(false)
const isFullscreen = ref(false)
const status = ref<{ tone: 'ok' | 'error'; text: string } | null>(null)
let statusTimer: ReturnType<typeof setTimeout> | null = null

const PALETTES = [
  { id: 'default', label: '原色', colors: null as string[] | null },
  {
    id: 'ember',
    label: '暖橙',
    colors: ['#c2410c', '#ea580c', '#f59e0b', '#84cc16', '#0ea5e9', '#8b5cf6'],
  },
  {
    id: 'ocean',
    label: '青蓝',
    colors: ['#0e7490', '#0891b2', '#06b6d4', '#22d3ee', '#6366f1', '#a855f7'],
  },
  {
    id: 'violet',
    label: '紫罗兰',
    colors: ['#6d28d9', '#7c3aed', '#a855f7', '#d946ef', '#ec4899', '#f43f5e'],
  },
  {
    id: 'forest',
    label: '森林',
    colors: ['#166534', '#15803d', '#22c55e', '#84cc16', '#eab308', '#14b8a6'],
  },
] as const

const exportBackground = computed(() => (colorTheme.value === 'dark' ? '#0f1115' : '#faf8f4'))

function showStatus(tone: 'ok' | 'error', text: string) {
  status.value = { tone, text }
  if (statusTimer) clearTimeout(statusTimer)
  statusTimer = setTimeout(() => {
    status.value = null
  }, 4200)
}

function closeMenus() {
  exportOpen.value = false
  paletteOpen.value = false
}

async function openData() {
  closeMenus()
  if (!canSwapData.value) return
  sampleCsv.value = ''
  if (isAntv.value) {
    const plot = await waitForAntVPlot(props.stage)
    const table = tableFromAntVData(plot?.options?.data)
    if (table) sampleCsv.value = toCsv(table)
  } else {
    const chart = await waitForEchartsInstance()
    if (chart) {
      const table = tableFromEchartsOption(chart.getOption() as Record<string, unknown>)
      if (table) sampleCsv.value = toCsv(table)
    }
  }
  dataOpen.value = true
}

async function applyData(table: ParsedTable) {
  if (isAntv.value) {
    const plot = await waitForAntVPlot(props.stage)
    if (!plot) {
      showStatus('error', 'AntV 图表实例尚未就绪，请稍后再试')
      return
    }
    try {
      const summary = applyAntVData(plot, table)
      showStatus('ok', `数据已替换：${summary}`)
      track('data_swap', {
        id: props.exampleId,
        library: props.library,
        ok: true,
        count: table.rows.length,
      })
    } catch (e) {
      const reason = e instanceof Error ? e.message : '数据替换失败'
      showStatus('error', reason)
      track('data_swap', { id: props.exampleId, library: props.library, ok: false, reason })
    }
    return
  }

  const chart = await waitForEchartsInstance()
  if (!chart) {
    showStatus('error', '图表实例尚未就绪，请稍后再试')
    return
  }
  try {
    const option = chart.getOption() as Record<string, unknown>
    const result = buildEchartsDataPatch(option, table)
    // 只 replaceMerge 本次真正替换的轴：饼图没有坐标轴，固定带 yAxis 会报 not found
    const replaceMerge = (['series', 'xAxis', 'yAxis'] as const).filter(
      (key) => key === 'series' || key in result.patch
    )
    chart.setOption(result.patch as never, {
      replaceMerge,
      lazyUpdate: false,
    })
    showStatus('ok', `数据已替换：${result.summary}`)
    track('data_swap', {
      id: props.exampleId,
      library: props.library,
      ok: true,
      count: table.rows.length,
    })
  } catch (e) {
    const reason = e instanceof Error ? e.message : '数据替换失败'
    showStatus('error', reason)
    track('data_swap', { id: props.exampleId, library: props.library, ok: false, reason })
  }
}

async function applyPalette(palette: (typeof PALETTES)[number]) {
  closeMenus()
  const chart = await waitForEchartsInstance()
  if (!chart) {
    showStatus('error', '图表实例尚未就绪，请稍后再试')
    return
  }
  try {
    if (palette.colors) {
      chart.setOption({ color: [...palette.colors] }, { lazyUpdate: false })
    } else {
      // “原色”不重建示例：把初始 option 的 color 写回，保留用户已换的数据
      const initial = chart.getOption().color
      chart.setOption({ color: initial ?? undefined }, { lazyUpdate: false })
    }
    showStatus('ok', `配色已切换为「${palette.label}」`)
    track('theme_change', {
      id: props.exampleId,
      library: props.library,
      to: palette.id,
    })
  } catch (e) {
    showStatus('error', e instanceof Error ? e.message : '配色切换失败')
  }
}

async function runExport(kind: 'png' | 'svg') {
  closeMenus()
  busy.value = true
  try {
    const options = { library: props.library, id: props.exampleId, pixelRatio: 2 }
    const result: ExportResult =
      kind === 'png'
        ? await exportPng(props.stage, options, exportBackground.value)
        : await exportSvg(props.stage, options, exportBackground.value)
    if (result.ok) showStatus('ok', `已导出 ${result.filename}`)
    else showStatus('error', result.reason)
    track('export', {
      id: props.exampleId,
      library: props.library,
      type: kind,
      ok: result.ok,
      reason: result.ok ? undefined : result.reason,
    })
  } finally {
    busy.value = false
  }
}

async function copySource() {
  closeMenus()
  if (!props.sourceCode) {
    showStatus('error', '当前示例没有可复制的源码')
    return
  }
  const ok = await copyText(props.sourceCode)
  showStatus(ok ? 'ok' : 'error', ok ? '源码已复制到剪贴板' : '复制失败，请打开源码后手动复制')
  track('copy', { id: props.exampleId, library: props.library, type: 'source', ok })
}

/** 复制当前运行时 option（含已替换的数据/配色），方便粘到项目里继续改。 */
async function copyOption() {
  closeMenus()
  const chart = await findEchartsInstance(props.stage)
  if (!chart) {
    showStatus('error', '当前示例没有可复制的 ECharts option')
    return
  }
  const ok = await copyText(JSON.stringify(chart.getOption(), null, 2))
  showStatus(ok ? 'ok' : 'error', ok ? '当前 option 已复制' : '复制失败，请检查剪贴板权限')
  track('copy', { id: props.exampleId, library: props.library, type: 'option', ok })
}

function toggleFullscreen() {
  if (document.fullscreenElement) {
    void document.exitFullscreen()
  } else {
    void props.panel?.requestFullscreen()
  }
}

function onFullscreenChange() {
  isFullscreen.value = !!document.fullscreenElement
}

function resetExample() {
  closeMenus()
  emit('reset')
  showStatus('ok', '已恢复示例的原始数据与配色')
}

function onDocumentClick() {
  closeMenus()
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('fullscreenchange', onFullscreenChange)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  if (statusTimer) clearTimeout(statusTimer)
})
</script>

<template>
  <div
    class="tb"
    :class="{ 'tb--immersive': immersive }"
    role="toolbar"
    aria-label="示例操作"
    @click.stop
  >
    <template v-if="!immersive">
      <button
        v-if="canSwapData"
        class="tb__btn tb__btn--primary"
        type="button"
        title="换一份数据"
        @click="openData"
      >
        <AppIcon icon="ms:database" :size="15" />
        <span class="tb__label">换数据</span>
      </button>

      <div v-if="canPalette" class="tb__group">
        <button
          class="tb__btn"
          type="button"
          title="系列配色"
          :aria-expanded="paletteOpen"
          @click="paletteOpen = !paletteOpen; exportOpen = false"
        >
          <AppIcon icon="ms:palette" :size="15" />
          <span class="tb__label">配色</span>
        </button>
        <div v-if="paletteOpen" class="tb__popover tb__popover--palette">
          <p class="tb__pop-title">系列配色</p>
          <button
            v-for="palette in PALETTES"
            :key="palette.id"
            type="button"
            class="tb__palette"
            @click="applyPalette(palette)"
          >
            <span class="tb__swatches">
              <i
                v-for="(color, index) in palette.colors ?? ['#64748b', '#94a3b8', '#cbd5e1']"
                :key="index"
                :style="{ background: color }"
              />
            </span>
            <span>{{ palette.label }}</span>
          </button>
        </div>
      </div>

      <div class="tb__group">
        <button
          class="tb__btn"
          type="button"
          title="导出图片"
          :disabled="busy"
          :aria-expanded="exportOpen"
          @click="exportOpen = !exportOpen; paletteOpen = false"
        >
          <AppIcon icon="ms:image" :size="15" />
          <span class="tb__label">导出</span>
        </button>
        <div v-if="exportOpen" class="tb__popover tb__popover--export">
          <button type="button" class="tb__export" @click="runExport('png')">
            <AppIcon icon="ms:image" :size="16" />
            <span>
              <b>PNG</b>
              <small>2x 位图，适合文档与分享</small>
            </span>
          </button>
          <button v-if="canSvg" type="button" class="tb__export" @click="runExport('svg')">
            <AppIcon icon="ms:shape_line" :size="16" />
            <span>
              <b>SVG</b>
              <small>矢量图，适合印刷与二次编辑</small>
            </span>
          </button>
          <button v-if="canSwapData" type="button" class="tb__export" @click="copyOption">
            <AppIcon icon="ms:data_object" :size="16" />
            <span>
              <b>复制 option</b>
              <small>含当前数据与配色，可直接粘进项目</small>
            </span>
          </button>
          <button type="button" class="tb__export" @click="copySource">
            <AppIcon icon="ms:content_copy" :size="16" />
            <span>
              <b>复制源码</b>
              <small>复制当前示例的 .vue 源码</small>
            </span>
          </button>
        </div>
      </div>

      <button class="tb__btn" type="button" title="恢复原始数据与配色" @click="resetExample">
        <AppIcon icon="ms:restart_alt" :size="15" />
        <span class="tb__label">重置</span>
      </button>
      <button
        class="tb__btn tb__btn--icon"
        type="button"
        :title="isFullscreen ? '退出全屏' : '全屏预览'"
        :aria-label="isFullscreen ? '退出全屏' : '全屏预览'"
        @click="toggleFullscreen"
      >
        <AppIcon :icon="isFullscreen ? 'ms:fullscreen_exit' : 'ms:fullscreen'" :size="15" />
      </button>
    </template>

    <template v-else>
      <button class="tb__btn" type="button" title="导出当前画面" :disabled="busy" @click="runExport('png')">
        <AppIcon icon="ms:photo_camera" :size="15" />
        <span class="tb__label">截图</span>
      </button>
      <button class="tb__btn" type="button" title="查看源码" @click="emit('open-source')">
        <AppIcon icon="ms:code" :size="15" />
        <span class="tb__label">源码</span>
      </button>
    </template>

    <Transition name="tb-status">
      <p v-if="status" class="tb__status" :class="`tb__status--${status.tone}`" role="status">
        <AppIcon :icon="status.tone === 'ok' ? 'ms:check_circle' : 'ms:error'" :size="14" />
        {{ status.text }}
      </p>
    </Transition>

    <DataSwapDialog
      v-if="canSwapData"
      v-model:open="dataOpen"
      :sample-csv="sampleCsv"
      :support-note="isAntv ? 'AntV 按字段名/字符串列/数值列自动映射' : 'ECharts 会按类目/数值列自动映射'"
      @apply="applyData"
    />
  </div>
</template>

<style scoped>
.tb {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 9;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border: 1px solid rgb(var(--color-text-rgb) / 0.09);
  border-radius: 11px;
  background: rgb(var(--color-surface-rgb) / 0.82);
  box-shadow: 0 6px 20px rgb(var(--color-shadow-rgb) / 0.1);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.tb__group {
  position: relative;
  display: flex;
}

.tb__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 30px;
  min-width: 30px;
  padding: 0 8px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: rgb(var(--color-text-secondary-rgb));
  font-family: var(--font-body);
  font-size: 0.7rem;
  font-weight: 500;
  cursor: pointer;
  transition:
    color 0.15s ease,
    background 0.15s ease;
}

.tb__btn:hover,
.tb__btn[aria-expanded='true'] {
  color: rgb(var(--color-text-rgb));
  background: rgb(var(--color-text-rgb) / 0.06);
}

.tb__btn:disabled {
  opacity: 0.55;
  cursor: progress;
}

.tb__btn--primary {
  color: rgb(var(--color-primary-rgb));
  background: rgb(var(--color-primary-rgb) / 0.08);
}

.tb__btn--primary:hover {
  color: rgb(var(--color-primary-rgb));
  background: rgb(var(--color-primary-rgb) / 0.14);
}

.tb__label {
  white-space: nowrap;
}

.tb__popover {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 190px;
  padding: 6px;
  border: 1px solid rgb(var(--color-text-rgb) / 0.1);
  border-radius: 12px;
  background: rgb(var(--color-surface-rgb));
  box-shadow: 0 14px 38px rgb(var(--color-shadow-rgb) / 0.18);
}

.tb__pop-title {
  margin: 4px 8px 6px;
  font-family: var(--font-mono);
  font-size: 0.6rem;
  letter-spacing: 0.08em;
  color: rgb(var(--color-text-secondary-rgb));
}

.tb__palette {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 7px 8px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: rgb(var(--color-text-rgb));
  font-size: 0.74rem;
  text-align: left;
  cursor: pointer;
}

.tb__palette:hover {
  background: rgb(var(--color-text-rgb) / 0.06);
}

.tb__swatches {
  display: inline-flex;
  gap: 2px;
}

.tb__swatches i {
  width: 10px;
  height: 10px;
  border-radius: 3px;
}

.tb__export {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  width: 100%;
  padding: 9px 8px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: rgb(var(--color-text-rgb));
  text-align: left;
  cursor: pointer;
}

.tb__export:hover {
  background: rgb(var(--color-text-rgb) / 0.06);
}

.tb__export b {
  display: block;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 600;
}

.tb__export small {
  display: block;
  margin-top: 2px;
  font-size: 0.65rem;
  color: rgb(var(--color-text-secondary-rgb));
}

.tb__status {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  display: flex;
  align-items: center;
  gap: 5px;
  width: max-content;
  max-width: min(420px, 80vw);
  margin: 0;
  padding: 6px 9px;
  border-radius: 7px;
  font-size: 0.68rem;
  line-height: 1.4;
  background: rgb(var(--color-surface-rgb));
  box-shadow: 0 6px 18px rgb(var(--color-shadow-rgb) / 0.12);
}

.tb__status--ok {
  color: rgb(var(--color-success-rgb));
}

.tb__status--error {
  color: rgb(var(--color-error-rgb));
}

.tb-status-enter-active,
.tb-status-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.tb-status-enter-from,
.tb-status-leave-to {
  opacity: 0;
  transform: translateY(-3px);
}

/* 沉浸态：固定右下角，替代原先单独的“查看源码”按钮 */
.tb--immersive {
  position: fixed;
  right: 16px;
  bottom: 92px;
  top: auto;
  z-index: 30;
  background: rgb(var(--m3-surface-container-rgb) / 0.72);
  border-color: rgb(var(--m3-outline-variant-rgb) / 0.4);
}

.tb--immersive .tb__status {
  top: auto;
  bottom: calc(100% + 8px);
}

@media (max-width: 900px) {
  .tb__label {
    display: none;
  }

  .tb__btn {
    padding: 0 7px;
  }
}

@media (max-width: 640px) {
  .tb {
    top: 8px;
    right: 8px;
    padding: 3px;
  }

  .tb__btn {
    height: 28px;
    min-width: 28px;
  }

  .tb__popover {
    max-width: calc(100vw - 32px);
  }
}
</style>
