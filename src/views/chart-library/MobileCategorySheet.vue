<script setup lang="ts">
import { ref } from 'vue'
import TreeSidebar from '@/components/layout/TreeSidebar.vue'
import type { TreeNode } from '@/components/layout/TreeSidebar.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import { useFocusTrap, useScrollLock } from '@/composables/useOverlay'

/**
 * 移动端分类底部 sheet：桌面侧栏在 <900px 隐藏后，这里承载同一棵分类树。
 * 打开时锁背景滚动并管理焦点；组件只负责“打开状态”，选中后由父级关掉。
 */
const open = defineModel<boolean>('open', { required: true })

defineProps<{
  items: TreeNode[]
  activeId: string
  allCount: number
  allIcon: string
  libraryName: string
}>()

const emit = defineEmits<{
  (e: 'select', id: string): void
}>()

const panel = ref<HTMLElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)

useScrollLock(open)
useFocusTrap(panel, open, closeButton)
</script>

<template>
  <Teleport to="body">
    <Transition name="mobile-filter">
      <div v-if="open" class="mobile-filter" @click.self="open = false">
        <aside
          ref="panel"
          class="mobile-filter__panel"
          role="dialog"
          aria-modal="true"
          aria-label="图表分类"
          tabindex="-1"
        >
          <header class="mobile-filter__head">
            <div>
              <p class="mobile-filter__eyebrow">{{ libraryName }}</p>
              <h2 class="mobile-filter__title">图表分类</h2>
            </div>
            <button
              ref="closeButton"
              type="button"
              class="mobile-filter__close"
              aria-label="关闭分类"
              @click="open = false"
            >
              <AppIcon icon="ms:close" :size="20" />
            </button>
          </header>
          <TreeSidebar
            class="mobile-filter__tree"
            :items="items"
            :active-id="activeId"
            mode="flat"
            :show-all="true"
            all-id="all"
            all-label="全部"
            :all-icon="`ms:${allIcon}`"
            :all-count="allCount"
            @select="emit('select', $event)"
          />
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.mobile-filter {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: flex-end;
  background: rgb(0 0 0 / 0.42);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}

.mobile-filter__panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: min(84dvh, 720px);
  max-height: 84dvh;
  padding: 8px 8px calc(12px + env(safe-area-inset-bottom));
  background: rgb(var(--color-surface-rgb));
  border-radius: 20px 20px 0 0;
  box-shadow: 0 -24px 60px rgb(var(--color-shadow-rgb) / 0.24);
}

.mobile-filter__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 12px 10px;
  border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / 0.14);
}

.mobile-filter__eyebrow {
  margin: 0 0 2px;
  font-size: 0.72rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.7);
}

.mobile-filter__title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.05rem;
  font-weight: 700;
  color: rgb(var(--color-text-rgb));
}

.mobile-filter__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: none;
  border-radius: 10px;
  background: rgb(var(--color-border-glass-rgb) / 0.08);
  color: rgb(var(--color-text-secondary-rgb));
  cursor: pointer;
}

/* 复用桌面 TreeSidebar，但去掉侧栏固定宽度/边框/滚动，交给 sheet 控制 */
.mobile-filter__tree {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.mobile-filter__tree :deep(.tree-sidebar) {
  width: 100%;
  height: auto;
  min-height: 0;
  border-right: none;
  background: transparent;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}

.mobile-filter-enter-active,
.mobile-filter-leave-active {
  transition: opacity 0.2s ease;
}

.mobile-filter-enter-active .mobile-filter__panel,
.mobile-filter-leave-active .mobile-filter__panel {
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.mobile-filter-enter-from,
.mobile-filter-leave-to {
  opacity: 0;
}

.mobile-filter-enter-from .mobile-filter__panel,
.mobile-filter-leave-to .mobile-filter__panel {
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {
  .mobile-filter-enter-active,
  .mobile-filter-leave-active,
  .mobile-filter-enter-active .mobile-filter__panel,
  .mobile-filter-leave-active .mobile-filter__panel {
    transition: none;
  }
}
</style>
