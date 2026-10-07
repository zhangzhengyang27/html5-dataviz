import { describe, expect, it } from 'vitest'
import { resolveLocalExample } from '../useLocalExample'

// 本地示例解析（真实 manifest + 真实 glob）：路径捕获是「查看代码」GitHub 直链的
// 数据源，路径必须与仓库目录结构一致
describe('resolveLocalExample', () => {
  it('命中本地 SFC：path 为仓库内 glob key，源码为 SFC 文本，元信息来自 manifest', async () => {
    const found = await resolveLocalExample('three', 'machineRoom')
    expect(found, 'three 库 machineRoom 应命中本地示例').toBeTruthy()
    expect(found!.path).toBe(
      '/src/chart-examples/three/threejs-lesson/02-machineroom/machineRoom.vue'
    )
    expect(found!.source).toContain('<template')
    expect(found!.example.title).toBeTruthy()
    expect(found!.example.loaderKind).toBe('local')
    // 懒加载包装：解析阶段不得触发 SFC 模块本体加载
    expect(typeof found!.component).toBe('object')
  })

  it('未命中（条目不在 manifest / 库不存在）返回 null，调用方走 JSON 兜底链路', async () => {
    expect(await resolveLocalExample('three', 'no-such-id')).toBeNull()
    expect(await resolveLocalExample('no-such-lib', 'machineRoom')).toBeNull()
  })
})
