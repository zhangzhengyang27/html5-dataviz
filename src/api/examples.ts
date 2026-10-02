import { get, post, patch, del } from './client'
import type { CodeExample } from '@/types'

/**
 * 分页响应类型
 */
export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

/**
 * 获取 Examples 列表（支持分页）
 * @param params 查询参数（topicSlug, categorySlug, search, sourceGroup, sourceFilePrefix, page, limit）
 * @param params.ids 多个示例 id 数组，内部会拼接为逗号分隔字符串
 */
export function getExamples(params?: {
  topicSlug?: string
  categorySlug?: string
  search?: string
  sourceFilePrefix?: string
  sourceGroup?: string
  /** 多个示例 id 数组（内部 join(',') 后传给后端） */
  ids?: string[]
  /** 标签过滤（内部 join(',') 后传给后端） */
  tags?: string[]
  page?: number
  limit?: number
}): Promise<PaginatedResponse<CodeExample>> {
  if (!params) {
    return get<PaginatedResponse<CodeExample>>('/examples')
  }
  const { ids, tags, ...rest } = params
  return get<PaginatedResponse<CodeExample>>('/examples', {
    ...rest,
    ...(ids && ids.length > 0 ? { ids: ids.join(',') } : {}),
    ...(tags && tags.length > 0 ? { tags: tags.join(',') } : {}),
  })
}

/**
 * 根据 id 获取 Example
 */
export function getExampleById(id: string): Promise<CodeExample> {
  return get<CodeExample>(`/examples/${encodeURIComponent(id)}`)
}

/**
 * 创建 Example
 */
export function createExample(
  data: Omit<CodeExample, 'createdAt' | 'updatedAt'>
): Promise<CodeExample> {
  return post<CodeExample>('/examples', data)
}

/**
 * 更新 Example
 */
export function updateExample(id: string, data: Partial<CodeExample>): Promise<CodeExample> {
  return patch<CodeExample>(`/examples/${encodeURIComponent(id)}`, data)
}

/**
 * 删除 Example
 */
export function deleteExample(id: string): Promise<void> {
  return del<void>(`/examples/${encodeURIComponent(id)}`)
}
