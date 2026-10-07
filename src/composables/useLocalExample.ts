import { defineAsyncComponent, type Component } from 'vue'
import { LOCAL_LIBRARY_MANIFESTS } from '@/chart-examples/manifest'
import type { ChartExample } from '@/types/chart-examples'

// 本地图表示例（方案 B：直接落 .vue 文件，vite glob 导入，不经过后端）
const localModules = import.meta.glob('@/chart-examples/**/*.vue')
const localSources = import.meta.glob('@/chart-examples/**/*.vue', {
  query: '?raw',
  import: 'default',
})

export interface LocalExample {
  /** 懒加载组件（defineAsyncComponent 包装，渲染时才真正加载 SFC） */
  component: Component
  /** SFC 源码文本（?raw） */
  source: string
  /** glob key：仓库内路径（/src/chart-examples/...），供「查看代码」直链 GitHub */
  path: string
  /** 由 manifest 元信息合成的示例对象 */
  example: ChartExample
}

function findLocalModule(
  id: string
): { loader: () => Promise<Component>; srcLoader: () => Promise<string>; path: string } | null {
  const file = `${id}.vue`
  // 优先精确匹配：{library}/{id}.vue（避免 chartjs/antv/apexcharts 的 xx-{id}.vue 误命中）
  for (const k of Object.keys(localModules)) {
    if (k.endsWith('/' + file)) {
      return {
        loader: localModules[k] as () => Promise<Component>,
        srcLoader: localSources[k] as () => Promise<string>,
        path: k,
      }
    }
  }
  // 兜底：仅当无精确匹配时才用宽松匹配（兼容历史命名）
  for (const k of Object.keys(localModules)) {
    if (k.endsWith(file)) {
      return {
        loader: localModules[k] as () => Promise<Component>,
        srcLoader: localSources[k] as () => Promise<string>,
        path: k,
      }
    }
  }
  return null
}

/**
 * 解析本地图表示例。命中返回组件 + 源码 + 仓库路径；未命中（库不存在/条目不在
 * manifest/无对应 SFC 文件）返回 null，由调用方走 JSON 兜底链路。
 */
export async function resolveLocalExample(
  library: string,
  id: string
): Promise<LocalExample | null> {
  const libManifest = LOCAL_LIBRARY_MANIFESTS[library]
  if (!libManifest || !libManifest.ids.has(id)) return null
  const found = findLocalModule(id)
  if (!found) return null
  const source = (await found.srcLoader()) ?? ''
  const meta = libManifest.manifest.find((e) => e.id === id)
  return {
    component: defineAsyncComponent(found.loader),
    source,
    path: found.path,
    example: {
      id,
      title: meta?.title ?? id,
      description: '',
      category: meta?.category ?? '',
      tags: meta?.tags ?? [],
      loaderKind: 'local',
      componentCode: source,
      // three 库：资产根路径注入（ASSET_HOST/FILE_HOST/HOST），组件经 props.example.globals 拼接
      globals: meta?.globals,
    } as ChartExample,
  }
}
