import { beforeEach, describe, expect, it } from 'vitest'
import {
  ALLOWED_PAYLOAD_KEYS,
  clearEvents,
  pushEvent,
  readEvents,
  sanitizePayload,
} from '../telemetryBuffer'

describe('telemetryBuffer', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('只保留白名单字段，并截断过长字符串', () => {
    const clean = sanitizePayload({
      query: '折线图'.repeat(100),
      id: 'line-simple',
      library: 'echarts',
      email: 'a@b.com',
      nested: { secret: true },
      ms: 12.5,
      ok: true,
      missing: undefined,
    })
    expect(clean).toMatchObject({
      id: 'line-simple',
      library: 'echarts',
      ms: 12.5,
      ok: true,
    })
    expect(clean.email).toBeUndefined()
    expect(clean.nested).toBeUndefined()
    expect((clean.query as string).length).toBe(200)
    expect(ALLOWED_PAYLOAD_KEYS.has('query')).toBe(true)
  })

  it('白名单不再包含已下架事件（换数据 / 配色）专用的字段', () => {
    expect([...ALLOWED_PAYLOAD_KEYS].filter((key) => key === 'count' || key === 'to')).toEqual([])
  })

  it('环形缓冲最多保留 200 条', () => {
    for (let index = 0; index < 205; index += 1) {
      pushEvent({
        name: 'search',
        at: new Date(2026, 0, 1, 0, 0, index).toISOString(),
        payload: { query: `q${index}` },
      })
    }
    const events = readEvents()
    expect(events).toHaveLength(200)
    expect(events[0].payload.query).toBe('q5')
    expect(events.at(-1)?.payload.query).toBe('q204')
  })

  it('清空后不残留', () => {
    pushEvent({ name: 'export', at: new Date().toISOString(), payload: { ok: true } })
    expect(readEvents()).toHaveLength(1)
    clearEvents()
    expect(readEvents()).toHaveLength(0)
  })
})
