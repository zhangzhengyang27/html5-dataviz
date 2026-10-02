/** * TreeSidebar - 通用树形侧边栏组件 * * 设计理念：VS Code / Figma 级别的精致侧边栏 * -
极简线条、微妙层次 * - 流畅动画、自然过渡 * - 专业工具的沉稳质感 */
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/common/AppIcon.vue'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TreeNode {
  id: string
  label: string
  icon?: string
  count?: number
  disabled?: boolean
  children?: TreeNode[]
  meta?: Record<string, unknown>
}

export interface TreeSidebarProps {
  items: TreeNode[]
  activeId?: string
  title?: string
  titleIcon?: string
  mode?: 'flat' | 'group' | 'tree'
  defaultExpanded?: string[]
  showAll?: boolean
  allId?: string
  allLabel?: string
  allIcon?: string
  allCount?: number
  groupContext?: string
}

const props = withDefaults(defineProps<TreeSidebarProps>(), {
  activeId: '',
  mode: 'group',
  defaultExpanded: () => [],
  showAll: false,
  allId: 'all',
  allLabel: '全部',
  allIcon: 'ms:apps',
  groupContext: '',
})

const emit = defineEmits<{
  select: [id: string, node: TreeNode, detail: { groupId?: string; path: TreeNode[] }]
  expand: [id: string, expanded: boolean]
}>()

// ─── State ────────────────────────────────────────────────────────────────────

const expanded = ref<Set<string>>(new Set(props.defaultExpanded))

watch(
  () => props.defaultExpanded,
  (next) => {
    expanded.value = new Set(next)
  }
)

const nodeMap = computed(() => {
  const map = new Map<string, TreeNode>()
  function walk(nodes: TreeNode[], path: TreeNode[] = []) {
    for (const node of nodes) {
      map.set(node.id, node)
      if (node.children?.length) {
        walk(node.children, [...path, node])
      }
    }
  }
  walk(props.items)
  return map
})

const allTotalCount = computed(() => {
  function sum(nodes: TreeNode[]): number {
    return nodes.reduce((acc, n) => acc + (n.count ?? 0) + sum(n.children ?? []), 0)
  }
  return sum(props.items)
})

const groupTotalCount = computed(() => {
  return props.items.reduce((acc, n) => acc + (n.count ?? 0), 0)
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isExpanded(id: string): boolean {
  return expanded.value.has(id)
}

function isActive(id: string): boolean {
  return props.activeId === id
}

function isGroupActive(node: TreeNode): boolean {
  if (props.mode === 'flat') return false
  if (isActive(node.id)) return true
  return (
    node.children?.some(
      (child) => isActive(child.id) || child.children?.some((grand) => isActive(grand.id))
    ) ?? false
  )
}

function toggleExpand(id: string) {
  const next = new Set(expanded.value)
  if (next.has(id)) {
    next.delete(id)
  } else {
    next.add(id)
  }
  expanded.value = next
  emit('expand', id, next.has(id))
}

function handleItemClick(node: TreeNode, groupId?: string) {
  if (node.disabled) return

  if (node.children?.length && props.mode !== 'flat') {
    toggleExpand(node.id)
    return
  }

  const path: TreeNode[] = groupId ? [nodeMap.value.get(groupId)!, node] : [node]
  emit('select', node.id, node, { groupId, path })
}

function handleGroupClick(node: TreeNode) {
  if (node.disabled) return
  if (node.children?.length && props.mode !== 'flat') {
    toggleExpand(node.id)
  }
  emit('select', node.id, node, { groupId: undefined, path: [node] })
}

function handleAllClick() {
  emit('select', props.allId, null as unknown as TreeNode, { groupId: undefined, path: [] })
}

function getGroupMeta(node: TreeNode): { count: number } {
  return {
    count: node.count ?? node.children?.reduce((s, c) => s + (c.count ?? 0), 0) ?? 0,
  }
}
</script>

<template>
  <nav class="tree-sidebar" aria-label="侧边导航">
    <!-- 标题区域 -->
    <div v-if="title" class="tree-sidebar__header">
      <span class="tree-sidebar__header-title">{{ title }}</span>
    </div>

    <!-- 内容区域 -->
    <div class="tree-sidebar__body">
      <!-- Flat 模式 -->
      <template v-if="mode === 'flat'">
        <button
          v-if="showAll"
          class="tree-sidebar__row"
          :class="{ 'is-active': isActive(allId) }"
          @click="handleAllClick"
        >
          <AppIcon :icon="allIcon" :size="14" class="tree-sidebar__row-icon" />
          <span class="tree-sidebar__row-label">{{ allLabel }}</span>
          <span v-if="allCount !== undefined || allTotalCount" class="tree-sidebar__row-count">
            {{ allCount ?? allTotalCount }}
          </span>
        </button>

        <button
          v-for="item in items"
          :key="item.id"
          class="tree-sidebar__row"
          :class="{ 'is-active': isActive(item.id) }"
          :disabled="item.disabled"
          @click="handleItemClick(item)"
        >
          <AppIcon
            v-if="item.icon"
            :icon="item.icon.startsWith('ms:') ? item.icon : `ms:${item.icon}`"
            :size="14"
            class="tree-sidebar__row-icon"
          />
          <span class="tree-sidebar__row-label">{{ item.label }}</span>
          <span v-if="item.count !== undefined" class="tree-sidebar__row-count">
            {{ item.count }}
          </span>
        </button>
      </template>

      <!-- Group / Tree 模式 -->
      <template v-else>
        <!-- 全部按钮 -->
        <button
          class="tree-sidebar__row tree-sidebar__row--all"
          :class="{ 'is-active': isActive(allId) }"
          @click="handleAllClick"
        >
          <AppIcon :icon="allIcon" :size="13" class="tree-sidebar__row-icon" />
          <span class="tree-sidebar__row-label">{{ allLabel }}</span>
          <span v-if="groupTotalCount" class="tree-sidebar__row-count">
            {{ groupTotalCount }}
          </span>
        </button>

        <!-- 分组列表 -->
        <div v-for="group in items" :key="group.id" class="tree-sidebar__section">
          <!-- 分组头部 -->
          <button
            v-if="group.children?.length"
            class="tree-sidebar__group"
            :class="{ 'is-active': isGroupActive(group) }"
            @click="handleGroupClick(group)"
          >
            <span class="tree-sidebar__group-label">{{ group.label }}</span>
            <span class="tree-sidebar__group-count">{{ getGroupMeta(group).count }}</span>
            <AppIcon
              icon="ms:chevron_right"
              :size="11"
              class="tree-sidebar__group-arrow"
              :class="{ 'is-open': isExpanded(group.id) }"
            />
          </button>

          <!-- 子项列表 -->
          <Transition name="sidebar-fade">
            <ul
              v-if="isExpanded(group.id) || !group.children?.length"
              class="tree-sidebar__children"
            >
              <li v-for="child in group.children ?? []" :key="child.id">
                <!-- 三级分组 -->
                <template v-if="child.children?.length">
                  <button
                    class="tree-sidebar__child-group"
                    :class="{ 'is-active': isGroupActive(child) }"
                    @click="handleItemClick(child, group.id)"
                  >
                    <span class="tree-sidebar__child-label">{{ child.label }}</span>
                    <span class="tree-sidebar__child-count">
                      {{ child.children.reduce((s, c) => s + (c.count ?? 0), 0) }}
                    </span>
                    <AppIcon
                      icon="ms:chevron_right"
                      :size="10"
                      class="tree-sidebar__child-arrow"
                      :class="{ 'is-open': isExpanded(child.id) }"
                    />
                  </button>

                  <Transition name="sidebar-fade">
                    <ul v-if="isExpanded(child.id)" class="tree-sidebar__grandchildren">
                      <li v-for="leaf in child.children" :key="leaf.id">
                        <button
                          class="tree-sidebar__leaf"
                          :class="{ 'is-active': isActive(leaf.id) }"
                          @click="handleItemClick(leaf, group.id)"
                        >
                          <span class="tree-sidebar__leaf-label">{{ leaf.label }}</span>
                          <span v-if="leaf.count !== undefined" class="tree-sidebar__leaf-count">
                            {{ leaf.count }}
                          </span>
                        </button>
                      </li>
                    </ul>
                  </Transition>
                </template>

                <!-- 普通子项 -->
                <template v-else>
                  <button
                    class="tree-sidebar__child"
                    :class="{ 'is-active': isActive(child.id) }"
                    @click="handleItemClick(child, group.id)"
                  >
                    <span class="tree-sidebar__child-dot" />
                    <span class="tree-sidebar__child-label">{{ child.label }}</span>
                    <span v-if="child.count !== undefined" class="tree-sidebar__child-count">
                      {{ child.count }}
                    </span>
                  </button>
                </template>
              </li>
            </ul>
          </Transition>
        </div>
      </template>
    </div>

    <slot name="footer" />
  </nav>
</template>

<style scoped>
/* ─── CSS Variables ─────────────────────────────────────────────────────────── */
.tree-sidebar {
  --sb-transition: 150ms cubic-bezier(0.4, 0, 0.2, 1);
  --sb-text: rgb(var(--color-text-rgb));
  --sb-text-muted: rgb(var(--color-text-secondary-rgb));
  --sb-text-faint: rgb(var(--color-text-secondary-rgb) / 0.5);
  --sb-accent: rgb(var(--color-primary-rgb));
  --sb-accent-bg: rgb(var(--color-primary-rgb) / 0.1);
  --sb-surface: rgb(var(--color-surface-rgb));
  --sb-hover: rgb(var(--color-surface-variant-rgb) / 0.5);
  --sb-border: rgb(var(--color-border-glass-rgb) / 0.08);
}

/* ─── Shell ────────────────────────────────────────────────────────────────── */
.tree-sidebar {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 8px;
  gap: 8px;
}

.tree-sidebar__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border: 1px solid var(--sb-border);
  border-radius: 8px;
  background: rgb(var(--color-surface-variant-rgb) / 0.3);
}

.tree-sidebar__header-title {
  font-family: var(--font-heading);
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--sb-text);
  letter-spacing: -0.01em;
}

.tree-sidebar__body {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}

.tree-sidebar__body::-webkit-scrollbar {
  width: 3px;
}

.tree-sidebar__body::-webkit-scrollbar-track {
  background: transparent;
}

.tree-sidebar__body::-webkit-scrollbar-thumb {
  background: var(--sb-border);
  border-radius: 2px;
}

.tree-sidebar__body::-webkit-scrollbar-thumb:hover {
  background: rgb(var(--color-border-glass-rgb) / 0.15);
}

/* ─── Row Base ─────────────────────────────────────────────────────────────── */
.tree-sidebar__row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 32px;
  padding: 0 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--sb-text-muted);
  font-family: var(--font-body);
  font-size: 0.8125rem;
  font-weight: 400;
  cursor: pointer;
  text-align: left;
  position: relative;
  transition:
    background var(--sb-transition),
    color var(--sb-transition);
}

.tree-sidebar__row:hover {
  background: var(--sb-hover);
  color: var(--sb-text);
}

.tree-sidebar__row.is-active {
  background: var(--sb-accent-bg);
  color: var(--sb-text);
  font-weight: 500;
}

.tree-sidebar__row.is-active .tree-sidebar__row-label {
  color: var(--sb-accent);
}

.tree-sidebar__row-icon {
  flex-shrink: 0;
  opacity: 0.7;
  transition: opacity var(--sb-transition);
}

.tree-sidebar__row.is-active .tree-sidebar__row-icon {
  opacity: 1;
}

.tree-sidebar__row-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tree-sidebar__row-count {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: 0.625rem;
  font-weight: 500;
  color: var(--sb-text-faint);
  padding: 2px 6px;
  border-radius: 4px;
  background: rgb(var(--color-surface-variant-rgb) / 0.4);
  transition:
    background var(--sb-transition),
    color var(--sb-transition);
}

.tree-sidebar__row.is-active .tree-sidebar__row-count {
  background: rgb(var(--color-error-rgb, 244 63 94) / 0.15);
  color: rgb(var(--color-error-rgb, 244 63 94));
}

/* ─── All Row ─────────────────────────────────────────────────────────────── */
.tree-sidebar__row--all {
  height: 32px;
  font-weight: 500;
}

/* ─── Section ─────────────────────────────────────────────────────────────── */
.tree-sidebar__section {
  margin-top: 4px;
}

/* ─── Group Header ─────────────────────────────────────────────────────────── */
.tree-sidebar__group {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 30px;
  padding: 0 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--sb-text-muted);
  font-family: var(--font-body);
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition:
    background var(--sb-transition),
    color var(--sb-transition);
}

.tree-sidebar__group:hover {
  background: var(--sb-hover);
  color: var(--sb-text);
}

.tree-sidebar__group.is-active {
  background: var(--sb-accent-bg);
  color: var(--sb-accent);
}

.tree-sidebar__group-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tree-sidebar__group-count {
  flex-shrink: 0;
  font-family: var(--font-body);
  font-size: 0.6875rem;
  font-weight: 400;
  font-style: italic;
  color: var(--sb-text-faint);
  opacity: 0.8;
}

.tree-sidebar__group-arrow {
  flex-shrink: 0;
  opacity: 0.3;
  transform: rotate(0deg);
  transition:
    transform 200ms cubic-bezier(0.4, 0, 0.2, 1),
    opacity var(--sb-transition),
    color var(--sb-transition);
}

.tree-sidebar__group:hover .tree-sidebar__group-arrow {
  opacity: 0.6;
}

.tree-sidebar__group-arrow.is-open {
  transform: rotate(90deg);
  opacity: 0.7;
  color: var(--sb-text-muted);
}

.tree-sidebar__group.is-active .tree-sidebar__group-arrow {
  opacity: 1;
  color: var(--sb-accent);
}

/* ─── Children List ─────────────────────────────────────────────────────────── */
.tree-sidebar__children {
  list-style: none;
  margin: 4px 0 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

/* ─── Child Item ──────────────────────────────────────────────────────────── */
.tree-sidebar__child {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 30px;
  padding: 0 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--sb-text-muted);
  font-family: var(--font-body);
  font-size: 0.8125rem;
  font-weight: 400;
  cursor: pointer;
  text-align: left;
  transition:
    background var(--sb-transition),
    color var(--sb-transition);
}

.tree-sidebar__child:hover {
  background: var(--sb-hover);
  color: var(--sb-text);
}

.tree-sidebar__child.is-active {
  background: var(--sb-accent-bg);
  color: var(--sb-accent);
  font-weight: 500;
}

.tree-sidebar__child-dot {
  display: none;
}

.tree-sidebar__child-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tree-sidebar__child-count {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: 0.625rem;
  font-weight: 500;
  color: var(--sb-text-faint);
  padding: 2px 6px;
  border-radius: 4px;
  background: rgb(var(--color-surface-variant-rgb) / 0.4);
}

.tree-sidebar__child.is-active .tree-sidebar__child-count {
  background: rgb(var(--color-error-rgb, 244 63 94) / 0.15);
  color: rgb(var(--color-error-rgb, 244 63 94));
}

/* ─── Child Group ─────────────────────────────────────────────────────────── */
.tree-sidebar__child-group {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 30px;
  padding: 0 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--sb-text-muted);
  font-family: var(--font-body);
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition:
    background var(--sb-transition),
    color var(--sb-transition);
}

.tree-sidebar__child-group:hover {
  background: var(--sb-hover);
  color: var(--sb-text);
}

.tree-sidebar__child-group.is-active {
  background: var(--sb-accent-bg);
  color: var(--sb-text);
}

.tree-sidebar__child-group.is-active .tree-sidebar__child-label {
  color: var(--sb-accent);
}

.tree-sidebar__child-arrow {
  flex-shrink: 0;
  opacity: 0.3;
  transform: rotate(0deg);
  transition:
    transform 200ms cubic-bezier(0.4, 0, 0.2, 1),
    opacity var(--sb-transition),
    color var(--sb-transition);
}

.tree-sidebar__child-group:hover .tree-sidebar__child-arrow {
  opacity: 0.6;
}

.tree-sidebar__child-arrow.is-open {
  transform: rotate(90deg);
  opacity: 0.7;
}

.tree-sidebar__child-group.is-active .tree-sidebar__child-arrow {
  opacity: 1;
  color: var(--sb-accent);
}

.tree-sidebar__child-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tree-sidebar__child-count {
  flex-shrink: 0;
  font-family: var(--font-body);
  font-size: 0.6875rem;
  font-weight: 400;
  font-style: italic;
  color: var(--sb-text-faint);
  opacity: 0.7;
}

/* ─── Grandchildren ─────────────────────────────────────────────────────────── */
.tree-sidebar__grandchildren {
  list-style: none;
  margin: 4px 0 0 16px;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

/* ─── Leaf ─────────────────────────────────────────────────────────────── */
.tree-sidebar__leaf {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 28px;
  padding: 0 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--sb-text-muted);
  font-family: var(--font-body);
  font-size: 0.75rem;
  font-weight: 400;
  cursor: pointer;
  text-align: left;
  transition:
    background var(--sb-transition),
    color var(--sb-transition);
}

.tree-sidebar__leaf:hover {
  background: var(--sb-hover);
  color: var(--sb-text);
}

.tree-sidebar__leaf.is-active {
  background: var(--sb-accent-bg);
  color: var(--sb-accent);
  font-weight: 500;
}

.tree-sidebar__leaf-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tree-sidebar__leaf-count {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: 0.5625rem;
  font-weight: 500;
  color: var(--sb-text-faint);
}

.tree-sidebar__leaf.is-active .tree-sidebar__leaf-count {
  color: var(--sb-accent);
}

/* ─── Transition ────────────────────────────────────────────────────────────── */
.sidebar-fade-enter-active,
.sidebar-fade-leave-active {
  transition:
    opacity 150ms ease,
    transform 150ms cubic-bezier(0.4, 0, 0.2, 1);
  transform-origin: top;
}

.sidebar-fade-enter-from,
.sidebar-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

/* ─── Reduced Motion ───────────────────────────────────────────────────────── */
@media (prefers-reduced-motion: reduce) {
  .tree-sidebar {
    --sb-transition: 0ms;
  }

  .sidebar-fade-enter-active,
  .sidebar-fade-leave-active {
    transition: none;
  }
}
</style>
