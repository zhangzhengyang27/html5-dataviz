import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { bigscreenList } from '@/config/bigscreenData'

// 封面路径配置过但文件缺失时，列表页卡片会 404 后静默回退图标——
// 此前 22 屏中 16 屏长期处于该状态。此测试锁死"配置必须对应真实文件"。
describe('bigscreenList 封面资产', () => {
  it('每个条目的 thumbnail 都指向 public/ 下真实存在的文件', () => {
    const missing = bigscreenList.filter(
      (item) => !existsSync(join(process.cwd(), 'public', item.thumbnail)),
    )
    expect(missing.map((m) => `${m.id} → ${m.thumbnail}`)).toEqual([])
  })
})
