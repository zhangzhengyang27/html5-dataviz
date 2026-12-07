<script setup lang="ts">
/**
 * ExampleToolbar - 示例详情页右下角的工具条：截图 + 源码。
 *
 * 设计边界：
 *  - 三个库（three / webgl / cesium）的详情页都是沉浸态，整页即示例。
 *  - 截图只读当前画面，不写回示例数据。
 *  - 导出失败必须显示原因，不能用一次 toast 假装成功。
 *  - 2026-12-06 echarts/antv 示例下架后，换数据 / 配色 / 复制 option 随之移除。
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import AppIcon from '@/components/common/AppIcon.vue'
import { theme as colorTheme } from '@/composables/useTheme'
import { track } from '@/composables/useTelemetry'
import { exportPng, type ExportResult } from '@/utils/exportChart'

const props = defineProps<{
  library: string
  exampleId: string
  /** 示例舞台元素：截图时从中找画布 */
  stage: HTMLElement | null
}>()

const emit = defineEmits<{
  'open-source': []
}>()

const busy = ref(false)
const status = ref<{ tone: 'ok' | 'error'; text: string } | null>(null)
let statusTimer: ReturnType<typeof setTimeout> | null = null

const exportBackground = computed(() => (colorTheme.value === 'dark' ? '#0f1115' : '#faf8f4'))

function showStatus(tone: 'ok' | 'error', text: string) {
  status.value = { tone, text }
  if (statusTimer) clearTimeout(statusTimer)
  statusTimer = setTimeout(() => {
    status.value = null
  }, 4200)
}

async function exportScreenshot() {
  busy.value = true
  try {
    const result: ExportResult = await exportPng(
      props.stage,
      { library: props.library, id: props.exampleId, pixelRatio: 2 },
      exportBackground.value
    )
    if (result.ok) showStatus('ok', `已导出 ${result.filename}`)
    else showStatus('error', result.reason)
    track('export', {
      id: props.exampleId,
      library: props.library,
      type: 'png',
      ok: result.ok,
      reason: result.ok ? undefined : result.reason,
    })
  } finally {
    busy.value = false
  }
}

onBeforeUnmount(() => {
  if (statusTimer) clearTimeout(statusTimer)
})
</script>

<template>
  <div class="tb" role="toolbar" aria-label="示例操作" @click.stop>
    <button class="tb__btn" type="button" title="导出当前画面" :disabled="busy" @click="exportScreenshot">
      <AppIcon icon="ms:photo_camera" :size="15" />
      <span class="tb__label">截图</span>
    </button>
    <button class="tb__btn" type="button" title="查看源码" @click="emit('open-source')">
      <AppIcon icon="ms:code" :size="15" />
      <span class="tb__label">源码</span>
    </button>

    <Transition name="tb-status">
      <p v-if="status" class="tb__status" :class="`tb__status--${status.tone}`" role="status">
        <AppIcon :icon="status.tone === 'ok' ? 'ms:check_circle' : 'ms:error'" :size="14" />
        {{ status.text }}
      </p>
    </Transition>
  </div>
</template>

<style scoped>
/* 固定在右下角，避开左上角的返回键与右上角的可信徽章。1100 压过舞台内的
   全部示例元素（舞台是 z 0 层叠上下文）与 body 级 lil-gui/dat.gui（1001） */
.tb {
  position: fixed;
  right: 16px;
  bottom: 92px;
  z-index: 1100;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.4);
  border-radius: 11px;
  background: rgb(var(--m3-surface-container-rgb) / 0.72);
  box-shadow: 0 6px 20px rgb(var(--color-shadow-rgb) / 0.1);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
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

.tb__btn:hover {
  color: rgb(var(--color-text-rgb));
  background: rgb(var(--color-text-rgb) / 0.06);
}

.tb__btn:disabled {
  opacity: 0.55;
  cursor: progress;
}

.tb__label {
  white-space: nowrap;
}

/* 状态提示出现在工具条上方：下方贴近视口边缘，展开会被裁掉 */
.tb__status {
  position: absolute;
  bottom: calc(100% + 8px);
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

@media (max-width: 900px) {
  .tb__label {
    display: none;
  }

  .tb__btn {
    padding: 0 7px;
  }
}
</style>
