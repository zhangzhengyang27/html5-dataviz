<script setup lang="ts">
import { computed } from 'vue'
// 显式引入组件本体：vitest 的 SSR 转换中 unplugin-vue-components 的 resolver 不生效
//（同 AppButton/AppInput 约定）；样式在 main.ts 全局引入
import { ElPagination } from 'element-plus/es/components/pagination/index.mjs'

export interface PaginationProps {
  page: number
  totalPages: number
  total?: number
  pageSize?: number
  pageSizeOptions?: (string | number)[]
  showTotal?: boolean
  showJumper?: boolean
  /** 是否显示每页条数下拉，默认 true */
  showSizeChanger?: boolean
  /** 只有一页时是否隐藏，默认 true */
  hideOnSinglePage?: boolean
}

const props = withDefaults(defineProps<PaginationProps>(), {
  total: 0,
  pageSize: 24,
  showTotal: true,
  showJumper: true,
  showSizeChanger: true,
  hideOnSinglePage: true,
})

const emit = defineEmits<{
  'update:page': [page: number]
  'update:pageSize': [pageSize: number]
  change: [page: number]
  pageSizeChange: [pageSize: number]
}>()

const totalRecords = computed(() => props.totalPages * props.pageSize)

const totalText = computed(() => {
  if (props.total) {
    return `共 ${props.total} 条 · 第 ${props.page} / ${props.totalPages} 页`
  }
  return `第 ${props.page} / ${props.totalPages} 页`
})

const pageSizes = computed(() =>
  (props.pageSizeOptions ?? [12, 24, 48, 96]).map((option) => Number(option))
)

const layout = computed(() => {
  const parts = ['prev', 'pager', 'next']
  if (props.showJumper && props.totalPages > 1) parts.push('jumper')
  if (props.showSizeChanger) parts.push('sizes')
  return parts.join(', ')
})

function handleChange(page: number) {
  emit('update:page', page)
  emit('change', page)
}

function handleSizeChange(size: number) {
  emit('update:pageSize', size)
  emit('pageSizeChange', size)
}
</script>

<template>
  <div v-if="!hideOnSinglePage || totalPages > 1" class="pagination-bar">
    <span v-if="showTotal" class="pagination-total">{{ totalText }}</span>
    <el-pagination
      :current-page="page"
      :total="totalRecords"
      :page-size="pageSize"
      :page-sizes="pageSizes"
      :layout="layout"
      :hide-on-single-page="false"
      :background="false"
      size="small"
      @current-change="handleChange"
      @size-change="handleSizeChange"
    />
  </div>
</template>

<style scoped>
.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 16px 0;
  font-family: var(--font-mono);
  font-size: var(--text-code-sm, 0.75rem);
}

.pagination-total {
  color: rgb(var(--color-text-secondary-rgb));
  white-space: nowrap;
}

.pagination-bar :deep(.el-pagination) {
  --el-pagination-font-size: 12px;
  --el-pagination-button-height: 28px;
  --el-pagination-button-width: 28px;
  --el-pagination-bg-color: transparent;
  --el-pagination-text-color: rgb(var(--color-text-secondary-rgb));
  --el-pagination-button-color: rgb(var(--color-text-secondary-rgb));
  --el-pagination-hover-color: rgb(var(--color-primary-rgb));
  gap: 6px;
}

.pagination-bar :deep(.el-pager li) {
  border-radius: var(--radius-sm, 4px);
  color: rgb(var(--color-text-secondary-rgb));
}

.pagination-bar :deep(.el-pager li:hover) {
  background: rgb(var(--color-surface-variant-rgb));
  color: rgb(var(--color-text-rgb));
}

.pagination-bar :deep(.el-pager li.is-active) {
  background: rgb(var(--color-surface-variant-rgb));
  border: 1px solid rgb(var(--color-border-glass-rgb));
  color: rgb(var(--color-primary-rgb));
  font-weight: 600;
}

.pagination-bar :deep(.el-pagination .el-select .el-input) {
  width: 96px;
}

.pagination-bar :deep(.el-pagination__jump) {
  color: rgb(var(--color-text-secondary-rgb));
}

.pagination-bar :deep(.el-input__wrapper) {
  background: rgb(var(--color-surface-rgb));
  box-shadow: 0 0 0 1px rgb(var(--color-border-glass-rgb)) inset;
}

.pagination-bar :deep(.el-input__inner) {
  color: rgb(var(--color-text-rgb));
  font-family: var(--font-mono);
}

@media (max-width: 640px) {
  .pagination-bar {
    flex-wrap: wrap;
    justify-content: center;
  }

  .pagination-total {
    width: 100%;
    text-align: center;
    margin-bottom: 4px;
  }

  /* 390px 下 7 个页码 + jumper + sizes 把布局视口撑到 448px；
     移动端保留翻页本身，隐藏低频的跳页/每页条数（仍可通过 URL/桌面端调整）。 */
  .pagination-bar :deep(.el-pagination__jump),
  .pagination-bar :deep(.el-pagination__sizes) {
    display: none;
  }

  .pagination-bar :deep(.el-pagination) {
    flex-wrap: wrap;
    justify-content: center;
    gap: 2px;
  }

  .pagination-bar :deep(.el-pager li) {
    min-width: 26px;
  }
}
</style>
