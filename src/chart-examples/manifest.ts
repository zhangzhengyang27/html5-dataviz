/**
 * 本地图表示例注册表：汇总 three / webgl / cesium 三个库的清单与 id 集合。
 * 各库清单在对应的 *-manifest.ts 里（冻结数据，由迁移脚本一次性生成）。
 */

export interface ChartExampleLocalMeta {
  id: string
  title: string
  category: string
  tags: string[]
  /** three 库专用：列表分区；缺省视为 example（主库） */
  section?: 'example' | 'webgpu' | 'course' | 'xr'
  /** three 库专用：资产根路径注入（ASSET_HOST/FILE_HOST/HOST），详情页挂载时透传给示例组件 */
  globals?: Record<string, string>
}

// ── three：迁移自 curio（gen-three-registry.mjs 已移除，./three-manifest.ts 为冻结数据）──
import { threeLocalManifest, threeLocalIds, threeCategoryOrder } from './three-manifest'
export { threeLocalManifest, threeLocalIds, threeCategoryOrder }

// ── webgl：迁移自 curio（gen-webgl-registry.mjs 已移除，./webgl-manifest.ts 为冻结数据）──
import { webglLocalManifest, webglLocalIds, webglCategoryOrder } from './webgl-manifest'
export { webglLocalManifest, webglLocalIds, webglCategoryOrder }

// ── cesium：迁移自 curio（2026-10-14，curio 侧 cesium 源保留——数字地球产品线仍在用）──
import { cesiumLocalManifest, cesiumLocalIds, cesiumCategoryOrder } from './cesium-manifest'
export { cesiumLocalManifest, cesiumLocalIds, cesiumCategoryOrder }

export const LOCAL_LIBRARY_MANIFESTS: Record<
  string,
  { manifest: ChartExampleLocalMeta[]; ids: Set<string> }
> = {
  three: { manifest: threeLocalManifest, ids: threeLocalIds },
  webgl: { manifest: webglLocalManifest, ids: webglLocalIds },
  cesium: { manifest: cesiumLocalManifest, ids: cesiumLocalIds },
}
