/**
 * 公共抽象相关类型定义
 *
 * 用于 useResourceFetch / useListFilter / useToolError 等 composable，
 * 以及 EmptyState 扩展后的 type 字段。
 */

/**
 * 列表筛选状态基础结构（列表页可 extends 此接口扩展自定义字段）
 */
export interface ListFilterState {
  /** 搜索关键词 */
  search: string
  /** 当前分类 slug */
  category?: string
  /** 当前分组 slug（如 sourceGroup） */
  group?: string
  /** 当前页码（仅当列表页将 page 纳入筛选状态时使用） */
  page?: number
  /** 任意扩展字段 */
  [key: string]: unknown
}

/**
 * useResourceFetch 返回值结构（用于类型推导与文档化）
 */
export interface ResourceFetchResult<T> {
  /** 数据 */
  data: import('vue').Ref<T | null>
  /** 是否加载中 */
  loading: import('vue').Ref<boolean>
  /** 错误对象 */
  error: import('vue').Ref<Error | null>
  /** 重新加载（不重置状态） */
  refresh: () => Promise<void>
  /** 执行加载（可重置状态） */
  execute: () => Promise<void>
}

/**
 * 详情页/列表页空状态类型
 * - empty: 数据为空
 * - error: 加载失败
 * - loading: 加载中
 * - not-found: 资源不存在（详情页专用）
 */
export type DetailEmptyStateType = 'empty' | 'error' | 'loading' | 'not-found'

/**
 * 工具页错误处理模式
 * - toast: 弹出 toast 提示
 * - message: 内联消息展示
 * - inline: 仅设置 error ref，由调用方自行渲染
 */
export type ToolErrorPattern = 'toast' | 'message' | 'inline'
