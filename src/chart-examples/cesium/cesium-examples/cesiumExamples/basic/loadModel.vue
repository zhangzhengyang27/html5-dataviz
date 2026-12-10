<template>
  <CesiumExampleScene
    :viewer-options="viewerOptions"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import CesiumExampleScene from '@cesium-examples/CesiumExampleScene.vue'
import { frameTileset } from '@cesium-examples/cesiumStageUtils'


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

    baseLayer: Cesium.ImageryLayer.fromProviderAsync(Cesium.ArcGisMapServerImageryProvider.fromUrl('https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer')),

    fullscreenButton: false,//是否显示全屏按钮，右下角全屏选择按钮

    timeline: false,//是否显示时间轴    

    infoBox: false,//是否显示信息框   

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

  // 3dtiles 模型：house 自带建筑体量，比狭长地形 test 资产更适合演示“加载模型”
  const tileset = await Cesium.Cesium3DTileset.fromUrl(FILE_HOST + '3dtiles/house/tileset.json')
  
  viewer.scene.primitives.add(tileset)

  // 贴地后返回建筑中心的地表坐标，后面放车和取景都复用这个点，避免沿用
  // 平移前的 boundingSphere.center 导致车悬空或相机对着空处。
  const surface = adjust3dtilesPosition(tileset)

  frameTileset(viewer, Cesium, tileset, { rangeFactor: 2.8, pitch: -0.4 })

  // gltf 模型停在建筑前的地面上；缩放上限收窄，避免 128px 最小尺寸把车
  // 放大到比建筑还高，破坏“模型比例”这个教学点。
  const carPosition = Cesium.Cartesian3.fromRadians(
    Cesium.Cartographic.fromCartesian(surface)!.longitude,
    Cesium.Cartographic.fromCartesian(surface)!.latitude,
    2,
  )
  viewer.entities.add({
      name: 'gltf',
      position: carPosition,
      orientation: Cesium.Transforms.headingPitchRollQuaternion(
        carPosition,
        new Cesium.HeadingPitchRoll(Math.PI, 0, 0),
      ),
      model: {
          uri: HOST + '/files/model/car.glb',
          minimumPixelSize: 64,
          maximumScale: 30,
      }
  })
  
  // 贴地：把 tileset 的包围球中心从原高度平移到地表
  function adjust3dtilesPosition(tileset: any) {
      const boundingSphere = tileset.boundingSphere
      const cartographic = Cesium.Cartographic.fromCartesian(boundingSphere.center)
      const surface = Cesium.Cartesian3.fromRadians(cartographic.longitude, cartographic.latitude, 0.0)
      const offset = Cesium.Cartesian3.subtract(surface, boundingSphere.center, new Cesium.Cartesian3())
      tileset.modelMatrix = Cesium.Matrix4.fromTranslation(offset)
      return surface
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
