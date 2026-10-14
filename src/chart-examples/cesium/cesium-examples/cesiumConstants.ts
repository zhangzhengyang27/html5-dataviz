/**
 * 天地图（Tianditu）访问令牌。
 *
 * 令牌属于凭据，不允许写入仓库：统一通过构建期环境变量 VITE_TDT_TOKEN 注入
 * （样例见仓库根 .env.example，本机真实值放 .env.local，后者已被 .gitignore 忽略）。
 */
export const TDT_TOKEN = import.meta.env.VITE_TDT_TOKEN || ''

if (!TDT_TOKEN) {
  console.warn(
    '[cesiumConstants] 未配置 VITE_TDT_TOKEN，依赖天地图底图的 Cesium 示例将无法加载瓦片。' +
      '请在 .env.local 中配置后重启开发服务器。'
  )
}

/**
 * 在线服务降级提示条（迁移时新增，curio 原版无）。
 *
 * 天地图 WMTS / WMS 等在线服务条目的教学点是在线服务本身，离线/无 token 环境
 * 无法等价替换（Build 产物的顶层导出只读，壳层替换构造器不可行），由这些条目在
 * onReady 开头 gate：挂提示条后提前 return，不构造在线 provider（零在线请求）。
 * 挂到 viewer 容器上随壳卸载自然销毁；壳的 disposeResidue 兜底清理同名类。
 */
export function mountOnlineServiceHint(container: HTMLElement | null | undefined, text: string) {
  const host = container ?? document.querySelector('.cesium-example-scene')
  if (!host || host.querySelector('.cesium-online-hint')) return
  const hint = document.createElement('div')
  hint.className = 'cesium-online-hint'
  hint.style.cssText =
    'position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:10;' +
    'padding:8px 14px;border-radius:6px;background:rgba(20,24,32,.82);color:#dbe2ee;' +
    'font-size:12px;line-height:1.6;pointer-events:none;max-width:80%;text-align:center;'
  hint.textContent = text
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative'
  host.appendChild(hint)
}

/** 天地图组共用的降级文案 */
export const TDT_HINT_TEXT =
  '此示例演示天地图在线服务接入：未配置 VITE_TDT_TOKEN，在线图层已降级。在 .env.local 配置 token 并重启后可见完整效果。'

/**
 * Cesium Ion 访问令牌（在线地形 createWorldTerrainAsync 等Ion 资产用）。
 * cesium@1.142 Build 产物自带的默认 token 已于 2026-08 过期（401），必须自行配置；
 * 未配置时依赖 Ion 地形的条目（terrainLayer/cesium_three）降级为椭球面并挂提示。
 */
export const ION_TOKEN = import.meta.env.VITE_CESIUM_ION_TOKEN || ''

export const ION_HINT_TEXT =
  '此示例演示 Cesium Ion 在线地形服务：未配置 VITE_CESIUM_ION_TOKEN（Build 自带默认 token 已过期），地形已降级为椭球面。在 .env.local 配置 token 并重启后可见完整效果。'
