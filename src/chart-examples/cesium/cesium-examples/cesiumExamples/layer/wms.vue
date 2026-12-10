<template>
  <CesiumExampleScene
    :viewer-options="viewerOptions"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import CesiumExampleScene from '@cesium-examples/CesiumExampleScene.vue'
import { createOfflineBasemap, focusChina } from '@cesium-examples/cesiumStageUtils'
import { mountOnlineServiceHint } from '@cesium-examples/cesium-examples/cesiumConstants'


const props = defineProps({
  example: {
    type: Object,
    default: () => ({})
  }
})

let Cesium: any = null
let viewer: any = null

function viewerOptions(Cesium: any) {
  return {
    imageryProvider: false,
    animation: false,//是否创建动画小器件，左下角仪表    
    baseLayerPicker: false,//是否显示图层选择器，右上角图层选择按钮
    fullscreenButton: false,//是否显示全屏按钮，右下角全屏选择按钮
    geocoder: false,//是否显示geocoder小器件，右上角查询按钮    
    homeButton: false,//是否显示Home按钮，右上角home按钮 
    sceneMode: Cesium.SceneMode.SCENE3D,//初始场景模式
    sceneModePicker: false,//是否显示3D/2D选择器，右上角按钮 
    navigationHelpButton: false,//是否显示右上角的帮助按钮  
    selectionIndicator: false,//是否显示选取指示器组件   
    timeline: false,//是否显示时间轴    
    infoBox: false,//是否显示信息框   
    scene3DOnly: true,//如果设置为true，则所有几何图形以3D模式绘制以节约GPU资源  
    orderIndependentTranslucency: false, //是否启用无序透明
    contextOptions: { webgl: { alpha: true } },
    skyBox: new Cesium.SkyBox({ show: false })
}
}

function onReady(ctx: any) {
  Cesium = ctx.cesium
  viewer = ctx.viewer

  const FILE_HOST = props.example?.globals?.FILE_HOST || "/external-examples/3d-file-server/"
  const HOST = props.example?.globals?.HOST || "/external-examples/three-cesium-examples/"
  const GLOBAL_CONFIG = {
    getLayerUrl: () => 'https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer',
    getFileUrl: (url: string) => FILE_HOST + url,
    ElMessage: (msg: any) => console.log('[ElMessage]', msg)
  }

  // WMS 是半透明雷达图层，下面必须有底图；否则只有蓝色地球。
  viewer.imageryLayers.add(createOfflineBasemap(Cesium))

  // 首屏先落中国上空 6,000km：这份雷达数据只覆盖美国，国内多数环境拿不到，
  // 不先取景就会停在默认全球视角（整屏一个蓝色小球，看不出是个图层示例）。
  // 高度取 6,000km 而不是 3,000km：降级时用的是单张全球离线底图，再近就糊成一片泥。
  focusChina(viewer, Cesium, { height: 6_000_000 })

  const WMS_URL = 'https://mesonet.agron.iastate.edu/cgi-bin/wms/nexrad/n0r.cgi?'
  const WMS_HINT_TEXT =
    '此示例演示在线 WMS 雷达图层：当前网络访问不到 mesonet.agron.iastate.edu，已降级为离线底图。联网后刷新可见雷达回波。'

  const addRadarLayer = () => {
    if (!viewer || viewer.isDestroyed()) return
    const wms = new Cesium.WebMapServiceImageryProvider({
      url: WMS_URL,
      layers: 'nexrad-n0r',
      credit: 'demo',
      parameters: {
        transparent: 'true',
        format: 'image/png',
      },
    })
    const layer = viewer.imageryLayers.addImageryProvider(wms)
    // 服务可达但瓦片失败（CORS、改版、限流）时把图层撤掉，避免半透明的空图层
    // 一直盖在底图上；errorEvent 可能重复触发，用 contains 防止重复移除。
    wms.errorEvent.addEventListener(() => {
      if (viewer.isDestroyed() || !viewer.imageryLayers.contains(layer)) return
      viewer.imageryLayers.remove(layer)
      mountOnlineServiceHint(viewer.container, WMS_HINT_TEXT)
    })
    // 雷达只覆盖美国本土，取景到本土上空 5,000km 才看得见回波斑块
    viewer.camera.flyTo({
      duration: 2,
      destination: Cesium.Cartesian3.fromDegrees(-96, 38, 5_000_000),
    })
  }

  // 先用一次带超时的探测决定“加图层并飞美国”还是“留在离线中国视角”。
  // no-cors 拿不到状态码，只能区分“网络层通/不通”，对降级判断已经够用。
  const probe = fetch('https://mesonet.agron.iastate.edu/', {
    mode: 'no-cors',
    signal: AbortSignal.timeout(5000),
  })
  probe.then(addRadarLayer).catch(() => {
    if (!viewer || viewer.isDestroyed()) return
    mountOnlineServiceHint(viewer.container, WMS_HINT_TEXT)
  })
}

function onBeforeDispose() {
  if (viewer && !viewer.isDestroyed()) {
    try {
      viewer.entities.removeAll()
    } catch (e) {}
  }
  Cesium = null
  viewer = null
}
</script>
