<template>
  <CesiumExampleScene
    :viewer-options="viewerOptions"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import CesiumExampleScene from '@cesium-examples/CesiumExampleScene.vue'


const props = defineProps({
  example: {
    type: Object,
    default: () => ({})
  }
})

let Cesium: any = null
let viewer: any = null

const viewerOptions = {

    animation: false,//是否创建动画小器件，左下角仪表    

    baseLayerPicker: false,//是否显示图层选择器，右上角图层选择按钮

    baseLayer: false, // 不显示默认图层

    fullscreenButton: false,//是否显示全屏按钮，右下角全屏选择按钮

    timeline: false,//是否显示时间轴    

    infoBox: false,//是否显示信息框   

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

  // 夜间贴图原图 13500x6750；tileWidth/tileHeight 设 256 会被压成一张极暗的
  // 低清纹理，看起来像蓝色空球。用 2048/1024 让城市灯光可见，同时避开
  // 大多数 WebGL 实现的 4096 纹理上限。
  let imagelayer = new Cesium.SingleTileImageryProvider({
      url: FILE_HOST + "images/offlineLayer/world_n_2048.jpg",
      tileWidth: 2048,
      tileHeight: 1024,
  });
  // 夜间贴图本身极暗（大部分像素接近黑色），默认亮度下城市灯光几乎不可见；
  // 略微提亮并提高对比度，让夜地球的灯光纹理显出来。
  const nightLayer = viewer.imageryLayers.addImageryProvider(imagelayer)
  nightLayer.brightness = 2.2
  nightLayer.contrast = 1.4
  nightLayer.gamma = 0.8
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
