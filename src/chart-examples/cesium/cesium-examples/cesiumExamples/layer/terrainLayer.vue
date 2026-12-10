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
import { ION_TOKEN, ION_HINT_TEXT, mountOnlineServiceHint } from '@cesium-examples/cesium-examples/cesiumConstants.js'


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

async function onReady(ctx: any) {
  Cesium = ctx.cesium
  viewer = ctx.viewer

  const FILE_HOST = props.example?.globals?.FILE_HOST || "/external-examples/3d-file-server/"
  const HOST = props.example?.globals?.HOST || "/external-examples/three-cesium-examples/"
  const GLOBAL_CONFIG = {
    getLayerUrl: () => 'https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer',
    getFileUrl: (url: string) => FILE_HOST + url,
    ElMessage: (msg: any) => console.log('[ElMessage]', msg)
  }

  viewer.scene.sun.show = false
  
  viewer.scene.moon.show = false
  
  viewer.scene.skyBox.show = false
  
  viewer.scene.backgroundColor = new Cesium.Color(0.0, 0.0, 0.0, 0.0)
  
  viewer._cesiumWidget._creditContainer.style.display = "none"
  
  // 加载地形（Ion 在线资产：Build 自带默认 token 已过期，无自配 token 时降级椭球面）
  if (ION_TOKEN) {
    Cesium.Ion.defaultAccessToken = ION_TOKEN
    viewer.terrainProvider = await Cesium.createWorldTerrainAsync({

        requestWaterMask: true,

        requestVertexNormals: true

    })
  } else {
    mountOnlineServiceHint(ctx.viewer?.container, ION_HINT_TEXT)
    viewer.imageryLayers.add(createOfflineBasemap(Cesium))
    focusChina(viewer, Cesium, { height: 3_000_000 })
  }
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
