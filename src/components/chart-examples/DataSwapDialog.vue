<script setup lang="ts">
/**
 * DataSwapDialog - 粘贴 CSV/JSON，实时解析并预览。
 *
 * 解析与图表映射分开：本组件只负责“文本 -> 表格”，
 * 具体能不能换成当前图表由父组件的 ECharts / AntV 映射器判断。
 */
import { computed, onBeforeUnmount, onMounted, ref, toRef, watch } from 'vue'
import AppIcon from '@/components/common/AppIcon.vue'
import AppButton from '@/components/common/AppButton.vue'
import { useFocusTrap, useScrollLock } from '@/composables/useOverlay'
import { parseTabular, TableParseError, type ParsedTable } from '@/utils/parseTabular'

const props = defineProps<{
  open: boolean
  /** 当前示例可回填的 CSV；没有则隐藏按钮 */
  sampleCsv?: string
  /** 能力说明，例如“仅支持直角坐标/饼图” */
  supportNote?: string
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  apply: [table: ParsedTable]
}>()

const panelRef = ref<HTMLElement | null>(null)
const closeRef = ref<HTMLButtonElement | null>(null)
const textareaRef = ref<HTMLTextAreaElement | null>(null)
const text = ref('')
const table = ref<ParsedTable | null>(null)
const error = ref<{ message: string; line?: number; column?: number } | null>(null)
const dragging = ref(false)
const fileName = ref('')

useScrollLock(toRef(props, 'open'))
useFocusTrap(panelRef, toRef(props, 'open'), closeRef)

const rowCount = computed(() => table.value?.rows.length ?? 0)
const columnCount = computed(() => table.value?.columns.length ?? 0)
const previewColumns = computed(() => table.value?.columns.slice(0, 6) ?? [])
const previewRows = computed(() => table.value?.rows.slice(0, 6) ?? [])
const canApply = computed(() => !!table.value && !error.value && rowCount.value > 0)

function parse() {
  const value = text.value.trim()
  if (!value) {
    table.value = null
    error.value = null
    return
  }
  try {
    table.value = parseTabular(value)
    error.value = null
  } catch (e) {
    table.value = null
    if (e instanceof TableParseError) {
      error.value = { message: e.message, line: e.line, column: e.column }
    } else {
      error.value = { message: e instanceof Error ? e.message : '解析失败' }
    }
  }
}

watch(text, parse)
watch(
  () => props.open,
  (open) => {
    if (!open) return
    text.value = ''
    table.value = null
    error.value = null
    fileName.value = ''
    requestAnimationFrame(() => textareaRef.value?.focus())
  }
)

function close() {
  emit('update:open', false)
}

function fillSample() {
  if (props.sampleCsv) text.value = props.sampleCsv
}

function apply() {
  if (!table.value || !canApply.value) return
  emit('apply', table.value)
  close()
}

function readFile(file: File) {
  if (!file) return
  if (file.size > 2 * 1024 * 1024) {
    error.value = { message: `文件为 ${(file.size / 1024 / 1024).toFixed(2)} MB，超过 2 MB 上限` }
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    fileName.value = file.name
    text.value = String(reader.result ?? '')
  }
  reader.onerror = () => {
    error.value = { message: '文件读取失败，请重试' }
  }
  reader.readAsText(file, 'utf-8')
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) readFile(file)
  input.value = ''
}

function onDrop(event: DragEvent) {
  dragging.value = false
  const file = event.dataTransfer?.files?.[0]
  if (file) readFile(file)
}

function onKeydown(event: KeyboardEvent) {
  if (!props.open) return
  if (event.key === 'Escape') close()
  if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && canApply.value) {
    event.preventDefault()
    apply()
  }
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))

defineExpose({ parse })
</script>

<template>
  <Teleport to="body">
    <Transition name="dsd">
      <div v-if="open" class="dsd" role="dialog" aria-modal="true" aria-label="换一份数据">
        <div class="dsd__backdrop" @click="close" />
        <div ref="panelRef" class="dsd__panel" tabindex="-1">
          <header class="dsd__head">
            <div>
              <p class="dsd__eyebrow">SWAP DATA · 本地处理</p>
              <h2 class="dsd__title">换一份数据</h2>
              <p class="dsd__sub">
                粘贴 CSV / JSON，或拖入文件。数据只在当前页面内处理，不会上传。
              </p>
            </div>
            <button ref="closeRef" class="dsd__close" type="button" aria-label="关闭" @click="close">
              <AppIcon icon="ms:close" :size="18" />
            </button>
          </header>

          <div class="dsd__body">
            <div class="dsd__input">
              <div class="dsd__toolbar">
                <label class="dsd__file">
                  <AppIcon icon="ms:upload_file" :size="15" />
                  选择文件
                  <input
                    type="file"
                    accept=".csv,.json,text/csv,application/json"
                    class="dsd__file-input"
                    @change="onFileChange"
                  />
                </label>
                <button
                  v-if="sampleCsv"
                  type="button"
                  class="dsd__sample"
                  @click="fillSample"
                >
                  <AppIcon icon="ms:table_chart" :size="15" />
                  载入当前示例数据
                </button>
                <span v-if="fileName" class="dsd__filename">{{ fileName }}</span>
              </div>

              <div
                class="dsd__drop"
                :class="{ 'dsd__drop--active': dragging }"
                @dragover.prevent="dragging = true"
                @dragleave.prevent="dragging = false"
                @drop.prevent="onDrop"
              >
                <textarea
                  ref="textareaRef"
                  v-model="text"
                  class="dsd__textarea"
                  spellcheck="false"
                  placeholder="类目,系列 A,系列 B&#10;一月,120,90&#10;二月,200,130&#10;&#10;也支持 JSON：[{ &quot;类目&quot;: &quot;一月&quot;, &quot;系列 A&quot;: 120 }]"
                />
              </div>

              <p v-if="error" class="dsd__error" role="alert">
                <AppIcon icon="ms:error" :size="15" />
                <span>
                  {{ error.message }}
                  <b v-if="error.line">（第 {{ error.line }} 行<template v-if="error.column">，第 {{ error.column }} 列</template>）</b>
                </span>
              </p>
              <p v-else-if="table" class="dsd__ok">
                <AppIcon icon="ms:check_circle" :size="15" />
                已识别 {{ rowCount }} 行 × {{ columnCount }} 列
                <span v-if="supportNote" class="dsd__note">· {{ supportNote }}</span>
              </p>
            </div>

            <div class="dsd__preview" aria-live="polite">
              <div class="dsd__preview-head">
                <span>数据预览</span>
                <span v-if="table" class="dsd__preview-meta">前 {{ previewRows.length }} 行</span>
              </div>
              <div v-if="table" class="dsd__table-wrap">
                <table class="dsd__table">
                  <thead>
                    <tr>
                      <th v-for="column in previewColumns" :key="column.key">
                        {{ column.label }}
                        <span class="dsd__type" :class="`dsd__type--${column.type}`">
                          {{ column.type === 'number' ? '123' : 'Abc' }}
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, index) in previewRows" :key="index">
                      <td v-for="column in previewColumns" :key="column.key">
                        {{ row[column.key] ?? '—' }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div v-else class="dsd__empty">
                <AppIcon icon="ms:table_chart" :size="28" />
                <p>解析成功后在这里预览</p>
              </div>
            </div>
          </div>

          <footer class="dsd__foot">
            <span class="dsd__hint">⌘/Ctrl + Enter 应用</span>
            <div class="dsd__actions">
              <AppButton variant="text" @click="close">取消</AppButton>
              <AppButton variant="primary" :disabled="!canApply" @click="apply">
                <AppIcon icon="ms:check" :size="15" />
                应用数据
              </AppButton>
            </div>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.dsd {
  position: fixed;
  inset: 0;
  z-index: 180;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
}

.dsd__backdrop {
  position: absolute;
  inset: 0;
  background: rgb(var(--color-scrim-rgb) / 0.56);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.dsd__panel {
  position: relative;
  width: min(920px, 100%);
  max-height: min(760px, 90vh);
  display: flex;
  flex-direction: column;
  border: 1px solid rgb(var(--color-border-glass-rgb) / 0.7);
  border-radius: 20px;
  background: rgb(var(--color-surface-rgb));
  box-shadow: 0 28px 80px rgb(var(--color-shadow-rgb) / 0.3);
  overflow: hidden;
}

.dsd__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding: 24px 26px 18px;
  border-bottom: 1px solid rgb(var(--color-text-rgb) / 0.08);
}

.dsd__eyebrow {
  margin: 0 0 8px;
  font-family: var(--font-mono);
  font-size: 0.62rem;
  letter-spacing: 0.16em;
  color: rgb(var(--color-primary-rgb));
}

.dsd__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.65rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: rgb(var(--color-text-rgb));
}

.dsd__sub {
  margin: 8px 0 0;
  font-size: 0.82rem;
  line-height: 1.6;
  color: rgb(var(--color-text-secondary-rgb));
}

.dsd__close {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgb(var(--color-text-rgb) / 0.1);
  border-radius: 999px;
  background: transparent;
  color: rgb(var(--color-text-secondary-rgb));
  cursor: pointer;
}

.dsd__close:hover {
  color: rgb(var(--color-text-rgb));
  background: rgb(var(--color-surface-variant-rgb));
}

.dsd__body {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 0;
  min-height: 0;
  flex: 1;
}

.dsd__input {
  padding: 20px 24px;
  border-right: 1px solid rgb(var(--color-text-rgb) / 0.08);
  min-width: 0;
}

.dsd__toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 10px;
}

.dsd__file,
.dsd__sample {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 0 10px;
  border: 1px solid rgb(var(--color-text-rgb) / 0.12);
  border-radius: 7px;
  background: transparent;
  color: rgb(var(--color-text-secondary-rgb));
  font-family: var(--font-body);
  font-size: 0.72rem;
  cursor: pointer;
  transition:
    color 0.15s ease,
    border-color 0.15s ease,
    background 0.15s ease;
}

.dsd__file:hover,
.dsd__sample:hover {
  color: rgb(var(--color-primary-rgb));
  border-color: rgb(var(--color-primary-rgb) / 0.4);
  background: rgb(var(--color-primary-rgb) / 0.06);
}

.dsd__file-input {
  display: none;
}

.dsd__filename {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.75);
}

.dsd__drop {
  border: 1px dashed rgb(var(--color-text-rgb) / 0.16);
  border-radius: 10px;
  background: rgb(var(--color-surface-variant-rgb) / 0.35);
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}

.dsd__drop--active {
  border-color: rgb(var(--color-primary-rgb) / 0.7);
  background: rgb(var(--color-primary-rgb) / 0.07);
}

.dsd__textarea {
  display: block;
  width: 100%;
  height: 266px;
  box-sizing: border-box;
  padding: 14px;
  border: none;
  outline: none;
  resize: vertical;
  background: transparent;
  color: rgb(var(--color-text-rgb));
  font-family: var(--font-mono);
  font-size: 0.76rem;
  line-height: 1.65;
}

.dsd__textarea::placeholder {
  color: rgb(var(--color-text-secondary-rgb) / 0.5);
}

.dsd__error,
.dsd__ok {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 10px 0 0;
  font-size: 0.75rem;
  line-height: 1.5;
}

.dsd__error {
  color: rgb(var(--color-error-rgb));
}

.dsd__ok {
  color: rgb(var(--color-success-rgb));
}

.dsd__note {
  color: rgb(var(--color-text-secondary-rgb));
}

.dsd__preview {
  padding: 20px 24px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: rgb(var(--color-surface-variant-rgb) / 0.22);
}

.dsd__preview-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 0.78rem;
  font-weight: 600;
  color: rgb(var(--color-text-rgb));
}

.dsd__preview-meta {
  font-family: var(--font-mono);
  font-size: 0.65rem;
  font-weight: 400;
  color: rgb(var(--color-text-secondary-rgb));
}

.dsd__table-wrap {
  overflow: auto;
  border: 1px solid rgb(var(--color-text-rgb) / 0.08);
  border-radius: 9px;
  background: rgb(var(--color-surface-rgb));
}

.dsd__table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  white-space: nowrap;
}

.dsd__table th,
.dsd__table td {
  padding: 8px 10px;
  text-align: left;
  border-bottom: 1px solid rgb(var(--color-text-rgb) / 0.07);
}

.dsd__table th {
  position: sticky;
  top: 0;
  background: rgb(var(--color-surface-variant-rgb));
  color: rgb(var(--color-text-secondary-rgb));
  font-weight: 600;
}

.dsd__type {
  margin-left: 5px;
  padding: 1px 4px;
  border-radius: 3px;
  font-size: 0.55rem;
  font-weight: 400;
}

.dsd__type--number {
  color: rgb(var(--color-primary-rgb));
  background: rgb(var(--color-primary-rgb) / 0.1);
}

.dsd__type--string {
  color: rgb(var(--color-text-secondary-rgb));
  background: rgb(var(--color-text-rgb) / 0.06);
}

.dsd__empty {
  flex: 1;
  min-height: 180px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px dashed rgb(var(--color-text-rgb) / 0.12);
  border-radius: 9px;
  color: rgb(var(--color-text-secondary-rgb) / 0.6);
}

.dsd__empty p {
  margin: 0;
  font-size: 0.74rem;
}

.dsd__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 24px;
  border-top: 1px solid rgb(var(--color-text-rgb) / 0.08);
}

.dsd__hint {
  font-family: var(--font-mono);
  font-size: 0.65rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.65);
}

.dsd__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dsd-enter-active,
.dsd-leave-active {
  transition: opacity 0.2s ease;
}

.dsd-enter-active .dsd__panel,
.dsd-leave-active .dsd__panel {
  transition:
    transform 0.24s var(--ease-out),
    opacity 0.2s ease;
}

.dsd-enter-from,
.dsd-leave-to {
  opacity: 0;
}

.dsd-enter-from .dsd__panel,
.dsd-leave-to .dsd__panel {
  transform: translateY(14px) scale(0.985);
  opacity: 0;
}

@media (max-width: 760px) {
  .dsd {
    padding: 0;
    align-items: flex-end;
  }

  .dsd__panel {
    width: 100%;
    max-height: 92vh;
    border-radius: 18px 18px 0 0;
  }

  .dsd__head {
    padding: 18px 18px 14px;
  }

  .dsd__body {
    grid-template-columns: 1fr;
    overflow-y: auto;
  }

  .dsd__input {
    padding: 16px 18px;
    border-right: none;
    border-bottom: 1px solid rgb(var(--color-text-rgb) / 0.08);
  }

  .dsd__preview {
    padding: 16px 18px;
    min-height: 220px;
  }

  .dsd__textarea {
    height: 170px;
  }

  .dsd__foot {
    padding: 12px 18px;
  }

  .dsd__hint {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dsd-enter-active,
  .dsd-leave-active,
  .dsd-enter-active .dsd__panel,
  .dsd-leave-active .dsd__panel {
    transition: none;
  }
}
</style>
