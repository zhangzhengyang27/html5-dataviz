<template>
  <div
    ref="containerRef"
    class="cesium-example-scene"
  />
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { TDT_TOKEN } from '@cesium-examples/cesium-examples/cesiumConstants.js'

const props = defineProps({
  /** Cesium Viewer 构造选项（对象或接收 Cesium 的函数） */
  viewerOptions: {
    type: [Object, Function],
    default: () => ({}),
  },
})

const emit = defineEmits(['ready', 'before-dispose'])

const containerRef = ref<HTMLElement | null>(null)
let viewer: any = null

/**
 * 本站零外链硬前提下的离线补丁（迁移自 curio 时新增，curio 原版无此节）：
 *
 * ① 76 个组件的背景底图硬编码 ArcGIS World_Imagery 在线服务。底图只是背景板而非
 *    教学点，这里把 fromUrl 整体重定向到内置单张全球影像
 *    （/external-examples/3d-file-server/images/offlineLayer/world_img.jpg），
 *    所有调用形态（Viewer baseLayer / imageryLayers.add / GLOBAL_CONFIG.getLayerUrl 传参）
 *    一次覆盖，组件零改动。代价：放大到城市级后模糊（单张 vs 多级瓦片）。
 * ② 5 个组件演示天地图 WMTS 接入（教学点=在线服务本身，无法离线化）。未配置
 *    VITE_TDT_TOKEN 时把 WMTS 构造器替换为透明 1px（data URL，绝不发起在线请求），
 *    页面其余逻辑照常运行，并在首次触发时挂出提示条。
 */
const LOCAL_BASEMAP_URL = '/external-examples/3d-file-server/images/offlineLayer/world_img.jpg'
const TRANSPARENT_1PX =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

function applyOfflinePatches(Cesium: any) {
  Cesium.ArcGisMapServerImageryProvider.fromUrl = () =>
    Promise.resolve(new Cesium.SingleTileImageryProvider({ url: LOCAL_BASEMAP_URL }))

  if (TDT_TOKEN) return
  let warned = false
  Cesium.WebMapTileServiceImageryProvider = function () {
    if (!warned) {
      warned = true
      console.warn(
        '[CesiumExampleScene] 未配置 VITE_TDT_TOKEN，天地图 WMTS 图层已降级为透明层（零在线请求）。' +
          '在 .env.local 配置 token 并重启后可查看完整效果。'
      )
      mountOnlineHint()
    }
    return new Cesium.SingleTileImageryProvider({ url: TRANSPARENT_1PX })
  } as any
}

/** 天地图降级提示条（pointer-events:none，随壳卸载时一并移除） */
function mountOnlineHint() {
  const container = containerRef.value
  if (!container || container.querySelector('.cesium-online-hint')) return
  const hint = document.createElement('div')
  hint.className = 'cesium-online-hint'
  hint.style.cssText =
    'position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:10;' +
    'padding:8px 14px;border-radius:6px;background:rgba(20,24,32,.82);color:#dbe2ee;' +
    'font-size:12px;line-height:1.6;pointer-events:none;max-width:80%;text-align:center;'
  hint.textContent =
    '此示例演示天地图在线服务接入：未配置 VITE_TDT_TOKEN，在线图层已降级。配置 token 后可见完整效果。'
  container.style.position = container.style.position || 'relative'
  container.appendChild(hint)
}

/** 壳卸载兜底：释放 viewer 的 WebGL 上下文 + 清理 lil-gui/提示条残留 DOM（16 个 GUI 示例防泄漏） */
function releaseCanvas(canvas: HTMLCanvasElement) {
  try {
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')
    const lose = gl && (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')
    if (lose) lose.loseContext()
  } catch {
    /* 上下文已失效时忽略 */
  }
}

function disposeResidue(el: HTMLElement | null) {
  const shellSelectors = ['.lil-gui', '.dg.ac', '.dg.main', '.cesium-online-hint']
  if (el) shellSelectors.forEach(sel => el.querySelectorAll(sel).forEach(node => node.remove()))
  // lil-gui/dat.gui 默认把面板挂到 body，不在壳子树内，需全局兜底
  ;['.lil-gui', '.dg.ac', '.dg.main'].forEach(sel => {
    document.querySelectorAll(sel).forEach(node => node.remove())
  })
}

function loadCesiumScript() {
  return new Promise((resolve, reject) => {
    if (window.Cesium) {
      resolve(window.Cesium)
      return
    }
    const script = document.createElement('script')
    script.src = '/node_modules/cesium/Build/Cesium/Cesium.js'
    script.onload = () => resolve(window.Cesium)
    script.onerror = () => reject(new Error('[CesiumExampleScene] failed to load Cesium.js'))
    document.head.appendChild(script)
  })
}

async function init() {
  if (!containerRef.value) return
  const Cesium: any = await loadCesiumScript()
  if (!Cesium) {
    console.warn('[CesiumExampleScene] window.Cesium is not available')
    return
  }
  applyOfflinePatches(Cesium)

  const resolvedOptions = typeof props.viewerOptions === 'function'
    ? props.viewerOptions(Cesium)
    : props.viewerOptions

  viewer = new Cesium.Viewer(containerRef.value!, {
    animation: false,
    baseLayerPicker: false,
    fullscreenButton: false,
    geocoder: false,
    homeButton: false,
    infoBox: false,
    sceneModePicker: false,
    selectionIndicator: false,
    timeline: false,
    navigationHelpButton: false,
    ...resolvedOptions,
  })

  const ctx = {
    get viewer() {
      return viewer
    },
    get scene() {
      return viewer?.scene
    },
    get camera() {
      return viewer?.camera
    },
    get entities() {
      return viewer?.entities
    },
    get dataSources() {
      return viewer?.dataSources
    },
    get cesium() {
      return Cesium
    },
    dispose,
  }

  emit('ready', ctx)
}

function dispose() {
  emit('before-dispose', { viewer })
  const canvas = viewer?.canvas
  if (viewer && !viewer.isDestroyed()) {
    viewer.destroy()
    viewer = null
  }
  if (canvas) releaseCanvas(canvas)
  disposeResidue(containerRef.value)
}

onMounted(() => {
  init().catch((err) => {
    console.warn('[CesiumExampleScene] init error:', err)
  })
})
onUnmounted(dispose)

defineExpose({
  get viewer() {
    return viewer
  },
})
</script>

<style scoped>
.cesium-example-scene {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #000;
}

.cesium-example-scene :deep(.cesium-viewer) {
  width: 100%;
  height: 100%;
}

.cesium-example-scene :deep(.cesium-viewer-bottom) {
  display: none;
}

.cesium-example-scene :deep(.cesium-viewer-toolbar) {
  display: none;
}
</style>
