<template>
  <div
    ref="containerRef"
    class="cesium-example-scene"
  />
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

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
 * 76 个组件的背景底图硬编码 ArcGIS World_Imagery 在线服务。底图只是背景板而非
 * 教学点，这里把 fromUrl 整体重定向到内置单张全球影像
 * （/external-examples/3d-file-server/images/offlineLayer/world_img.jpg），
 * 所有调用形态（Viewer baseLayer / imageryLayers.add / GLOBAL_CONFIG.getLayerUrl 传参）
 * 一次覆盖，组件零改动。代价：放大到城市级后模糊（单张 vs 多级瓦片）。
 *
 * 天地图 WMTS/WMS/Cesium Ion 等在线服务条目不在此补丁（Build 产物的顶层导出属性
 * 只读不可配置，替换构造器会抛 TypeError）；它们的降级在各自组件的 onReady 里
 * 显式 gate（见 cesiumConstants.ts 的 mountTdtHint 与 cesium README 处置表）。
 */
const LOCAL_BASEMAP_URL = '/external-examples/3d-file-server/images/offlineLayer/world_img.jpg'

function applyOfflinePatches(Cesium: any) {
  Cesium.ArcGisMapServerImageryProvider.fromUrl = () =>
    Promise.resolve(new Cesium.SingleTileImageryProvider({ url: LOCAL_BASEMAP_URL }))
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
    // widgets.css 提供 .cesium-widget-cesiumWidgetContainer { height:100% } 等
    // widget 容器链样式：缺失时 Viewer 画布塌到 300×150 默认尺寸（整页黑屏，
    // DOM/错误信号全绿故 sweep 检不出——2026-10-14 浏览器像素级实测定位）。
    // Build/Cesium/Widgets/ 随 copy-cesium-deps 拷进 dist，dev 由 vite 直接伺服。
    if (!document.querySelector('link[data-cesium-widgets-css]')) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = '/node_modules/cesium/Build/Cesium/Widgets/widgets.css'
      link.setAttribute('data-cesium-widgets-css', '')
      document.head.appendChild(link)
    }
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
    // 默认无底图：不传 baseLayer 时 1.142 的 Viewer 会加载 Cesium Ion 在线资产
    //（内网部署 401 噪音 + 外链硬信号）。10 个未显式传 baseLayer 的组件由壳兜底
    // 黑球，底图由组件在 onReady 里自己 add；组件传的 baseLayer 在下方覆盖默认值。
    baseLayer: false,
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
