import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { nextTick } from 'vue'
import { useListFilter } from '../useListFilter'

describe('useListFilter URL 同步', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/charts/three')
    vi.useFakeTimers()
  })

  afterEach(() => {
    window.history.replaceState(null, '', '/')
    vi.useRealTimers()
  })

  it('从 URL query 恢复初始筛选状态', () => {
    window.history.replaceState(null, '', '/charts/three?q=地球&cat=地球')
    const { filters, debouncedFilters } = useListFilter<{ search: string; category: string }>({
      initial: { search: '', category: '' },
      syncUrl: true,
      urlKeys: { search: 'q', category: 'cat' },
    })
    expect(filters.search).toBe('地球')
    expect(filters.category).toBe('地球')
    // debouncedFilters 立即可用恢复值，首屏查询不空转
    expect(debouncedFilters.value.search).toBe('地球')
  })

  it('筛选变化经防抖后写回 URL；清空时移除对应参数', async () => {
    const { filters } = useListFilter<{ search: string; category: string }>({
      initial: { search: '', category: '' },
      debounce: 300,
      syncUrl: true,
      urlKeys: { search: 'q', category: 'cat' },
    })
    filters.search = 'bar'
    await vi.advanceTimersByTimeAsync(300 + 50)
    await nextTick()
    expect(window.location.search).toContain('q=bar')

    filters.search = ''
    await vi.advanceTimersByTimeAsync(300 + 50)
    await nextTick()
    expect(window.location.search).not.toContain('q=')
  })

  it('syncUrl: false 时不读写 URL', async () => {
    const writeSpy = vi.spyOn(window.history, 'replaceState')
    const { filters } = useListFilter<{ search: string; category: string }>({
      initial: { search: '', category: '' },
      syncUrl: false,
    })
    filters.search = 'abc'
    await vi.advanceTimersByTimeAsync(400)
    expect(window.location.search).toBe('')
    expect(writeSpy).not.toHaveBeenCalled()
  })
})
