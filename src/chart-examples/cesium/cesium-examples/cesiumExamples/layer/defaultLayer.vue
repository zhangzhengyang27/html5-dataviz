<template>
  <CesiumExampleScene
    :viewer-options="viewerOptions"
    @ready="onReady"
  />
</template>

<script setup lang="ts">
import CesiumExampleScene from '@cesium-examples/CesiumExampleScene.vue'
import { createOfflineBasemap } from '@cesium-examples/cesiumStageUtils'

const viewerOptions = {
  animation: false,
  baseLayerPicker: false,
  fullscreenButton: false,
  geocoder: false,
  homeButton: false,
  infoBox: false,
  navigationHelpButton: false,
  sceneModePicker: false,
  selectionIndicator: false,
  timeline: false,
  imageryProvider: false,
  scene3DOnly: true,
  orderIndependentTranslucency: false,
  contextOptions: { webgl: { alpha: true } },
  skyBox: null,
}

function onReady(ctx: any) {
  const viewer = ctx.viewer
  // 本页演示“默认图层”，但壳层默认 baseLayer=false；补一张离线全球底图，
  // 否则 Viewer 只剩默认蓝色球，学生看不到任何图层内容。
  viewer.imageryLayers.add(createOfflineBasemap(ctx.cesium))
  viewer.scene.sun.show = false
  viewer.scene.moon.show = false
  viewer.scene.skyBox.show = false
  viewer.scene.backgroundColor = new ctx.cesium.Color(0.0, 0.0, 0.0, 0.0)
}
</script>
