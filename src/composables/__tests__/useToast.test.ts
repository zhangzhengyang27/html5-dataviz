import { describe, expect, it, vi, beforeEach } from 'vitest'

vi.mock('element-plus/es/components/message/style/css', () => ({}))
const { elMessageMock } = vi.hoisted(() => ({ elMessageMock: vi.fn() }))
vi.mock('element-plus', () => ({ ElMessage: elMessageMock }))

import { toast, useToast } from '../useToast'

describe('useToast', () => {
  beforeEach(() => {
    elMessageMock.mockClear()
  })

  it('不依赖全局 $message，直接调用 ElMessage 弹出提示', () => {
    toast.success('已复制')
    expect(elMessageMock).toHaveBeenCalledTimes(1)
    expect(elMessageMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'success', message: '已复制' })
    )
  })

  it('四种级别都能透传，默认时长 3 秒（3000ms）', () => {
    toast.error('失败')
    toast.warning('警告')
    toast.info('提示')
    expect(elMessageMock).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ type: 'error', message: '失败' })
    )
    expect(elMessageMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ type: 'warning', message: '警告' })
    )
    expect(elMessageMock).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({ type: 'info', message: '提示' })
    )
    for (const call of elMessageMock.mock.calls) {
      expect(call[0]).toMatchObject({ duration: 3000 })
    }
  })

  it('useToast() 与顶层 toast 是同一实现', () => {
    const { toast: toastFromHook } = useToast()
    toastFromHook.success('来自 hook')
    expect(elMessageMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'success', message: '来自 hook' })
    )
  })
})
