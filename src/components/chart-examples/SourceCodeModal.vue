<script setup lang="ts">
/**
 * SourceCodeModal - 源代码查看弹窗（只读）
 *
 * Teleport 到 body 的轻量弹窗：遮罩点击 / Escape / 关闭按钮均可关闭。
 * 内部复用 CodeBlock（Shiki 高亮 + 复制 + 折叠），不引入任何编辑器依赖。
 */
import { onBeforeUnmount, onMounted, watch } from 'vue'
import CodeBlock from '@/components/common/code/CodeBlock.vue'
import AppIcon from '@/components/common/AppIcon.vue'

const props = defineProps<{
  /** 是否打开（v-model:open） */
  open: boolean
  /** 标题（示例名） */
  title: string
  /** 源码内容 */
  code: string
  /** 代码语言（vue / javascript） */
  language: string
  /** 标题栏文件名 */
  filename: string
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

function close() {
  emit('update:open', false)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') close()
}

// 打开期间锁定页面滚动并监听 Escape
watch(
  () => props.open,
  (open) => {
    document.documentElement.style.overflow = open ? 'hidden' : ''
  }
)

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.documentElement.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="scm">
      <div v-if="open" class="scm" role="dialog" aria-modal="true" :aria-label="`${title} 源代码`">
        <div class="scm__backdrop" @click="close" />
        <div class="scm__panel">
          <header class="scm__head">
            <div class="scm__head-text">
              <span class="scm__title">{{ title }}</span>
              <span class="scm__filename">
                <AppIcon icon="ms:description" :size="13" />
                {{ filename }}
              </span>
            </div>
            <button class="scm__close" type="button" aria-label="关闭" @click="close">
              <AppIcon icon="ms:close" :size="18" />
            </button>
          </header>
          <div class="scm__body">
            <CodeBlock
              :code="code"
              :language="language"
              :title="filename"
              :show-line-numbers="true"
              :show-copy-button="true"
              :collapsible="false"
              max-height="calc(84vh - 96px)"
            />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.scm {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4vh 4vw;
}

.scm__backdrop {
  position: absolute;
  inset: 0;
  background: rgb(var(--color-background-rgb) / 0.6);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.scm__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(960px, 100%);
  max-height: 92vh;
  border-radius: var(--radius-lg);
  border: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.6);
  background: rgb(var(--m3-surface-container-rgb));
  box-shadow: var(--shadow-lg, 0 24px 64px rgb(0 0 0 / 0.35));
  overflow: hidden;
}

.scm__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 18px;
  border-bottom: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.4);
  background: rgb(var(--m3-surface-container-low-rgb));
}

.scm__head-text {
  display: flex;
  align-items: baseline;
  gap: 12px;
  min-width: 0;
}

.scm__title {
  font-family: var(--font-heading);
  font-size: 1.0625rem;
  font-weight: 700;
  color: rgb(var(--color-text-rgb));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.scm__filename {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: 12px;
  color: rgb(var(--color-primary-rgb));
  background: rgb(var(--color-primary-rgb) / 0.1);
  border: 1px solid rgb(var(--color-primary-rgb) / 0.25);
  border-radius: 6px;
  padding: 2px 9px;
}

.scm__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: rgb(var(--color-text-secondary-rgb));
  cursor: pointer;
  transition: all 0.15s ease;
}

.scm__close:hover {
  background: rgb(var(--m3-surface-container-highest-rgb));
  color: rgb(var(--color-text-rgb));
  border-color: rgb(var(--m3-outline-variant-rgb) / 0.6);
}

.scm__body {
  min-height: 0;
  overflow: auto;
  padding: 14px 16px 16px;
}

/* 过渡动画 */
.scm-enter-active,
.scm-leave-active {
  transition: opacity 0.2s ease;
}

.scm-enter-active .scm__panel,
.scm-leave-active .scm__panel {
  transition:
    transform 0.22s cubic-bezier(0.16, 1, 0.3, 1),
    opacity 0.2s ease;
}

.scm-enter-from,
.scm-leave-to {
  opacity: 0;
}

.scm-enter-from .scm__panel,
.scm-leave-to .scm__panel {
  transform: translateY(14px) scale(0.985);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .scm-enter-active,
  .scm-leave-active,
  .scm-enter-active .scm__panel,
  .scm-leave-active .scm__panel {
    transition: none;
  }
}
</style>
