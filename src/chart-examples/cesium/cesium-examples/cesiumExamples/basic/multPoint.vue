<template>
  <CesiumExampleScene
    :viewer-options="viewerOptions"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import CesiumExampleScene from '@cesium-examples/CesiumExampleScene.vue'
import { createOfflineBasemap } from '@cesium-examples/cesiumStageUtils'

const HOST = '/external-examples/three-cesium-examples/'

let Cesium: any = null
let viewer: any = null
let billboards: any = null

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
  baseLayer: false,
}

function onReady(ctx: any) {
  Cesium = ctx.cesium
  viewer = ctx.viewer

  viewer.imageryLayers.add(createOfflineBasemap(Cesium))

  // 原相机在 104km 高空、direction 朝上，画面里只剩黑底和零散彩点；
  // 退到 12,000km 俯视东亚，点阵与地球的位置关系才看得出来。
  viewer.camera.setView({
    destination: Cesium.Cartesian3.fromDegrees(110, 28, 12_000_000),
    orientation: {
      heading: 0,
      pitch: Cesium.Math.toRadians(-90), // 弧度：直接写 -90 会被当成 -5157°，相机朝天
      roll: 0,
    },
  })

  // 点中某个点就把它来自哪条经纬度回显出来：billboard 的 id 里编码了坐标，
  // 否则这一页只能看到“一片点”，不知道点多密、点在哪。
  const hud = document.createElement('div')
  hud.style.cssText =
    'position:absolute;left:16px;bottom:64px;padding:6px 10px;border-radius:6px;' +
    'font:12px/1.5 ui-monospace,monospace;color:#e6f1f8;background:rgba(12,24,34,.82);' +
    'pointer-events:none;white-space:nowrap;'
  hud.textContent = '点击任意点，查看它对应的经纬度'
  viewer.container.appendChild(hud)

  viewer.screenSpaceEventHandler.setInputAction(function (event: any) {
    const picked = viewer.scene.pick(event.position)
    if (!picked || !picked.id) {
      hud.textContent = '点击任意点，查看它对应的经纬度'
      return
    }
    // id 形如 billboard-116-38，经度可能是负数，必须按正则取数而不是按 '-' 切分
    const matched = /^billboard-(-?\d+)-(-?\d+)$/.exec(String(picked.id))
    hud.textContent = matched
      ? `选中点：${matched[1]}°, ${matched[2]}°（网格步长 2°）`
      : '点击任意点，查看它对应的经纬度'
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)

  billboards = new Cesium.BillboardCollection()
  viewer.scene.primitives.add(billboards)

  const color = () => new Cesium.Color(Math.random(), Math.random(), Math.random(), 1)

  // 步长取 2°（经度 180 × 纬度 90 ≈ 1.6 万个点）：1° 的 6.4 万个点会把主线程占满，
  // 首帧要等十几秒底图才贴上去，观感反而像坏了。2° 依然能铺满全球，加载快一个量级。
  for (let longitude = -180; longitude < 180; longitude += 2) {
    for (let latitude = -90; latitude < 90; latitude += 2) {
      billboards.add({
        position: Cesium.Cartesian3.fromDegrees(longitude, latitude),
        image: HOST + '/files/author/z2586300277.png',
        scale: 0.05,
        // 万级 billboard 不按距离缩放会糊成一片色块；近处保留头像细节，
        // 万公里外缩到 0.05（约 3px），点阵看得清又不会盖住地表。
        scaleByDistance: new Cesium.NearFarScalar(1.0e5, 0.35, 2.0e7, 0.05),
        translucencyByDistance: new Cesium.NearFarScalar(1.0e5, 1, 2.0e7, 0.9),
        color: color(),
        id: 'billboard' + '-' + longitude + '-' + latitude,
      })
    }
  }
}

function onBeforeDispose() {
  if (viewer && !viewer.isDestroyed()) {
    viewer.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK)
    if (billboards) {
      viewer.scene.primitives.remove(billboards)
      billboards = null
    }
  }
  Cesium = null
  viewer = null
}
</script>
