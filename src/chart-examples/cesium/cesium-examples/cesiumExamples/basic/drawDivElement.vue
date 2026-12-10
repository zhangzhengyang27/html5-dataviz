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

function viewerOptions(Cesium: any) {
  return {
    animation: false, // 启用动画器件
    baseLayerPicker: false, // 是否显示图层选择器，右上角图层选择按钮
    baseLayer: Cesium.ImageryLayer.fromProviderAsync(Cesium.ArcGisMapServerImageryProvider.fromUrl('https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer')),
    fullscreenButton: false, // 是否显示全屏按钮，右下角全屏选择按钮
    timeline: false, // 是否显示时间轴    
    infoBox: false, // 是否显示信息框   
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

  // 隐藏Cesium Logo
  viewer._cesiumWidget._creditContainer.style.display = "none";
  // 启用地形深度测试，确保正确渲染
  viewer.scene.globe.depthTestAgainstTerrain = false
  /**
   * 设置相机初始视角
   * 将视角定位到飞行轨迹中心区域
   */
  // 干净画布：这一页的取景只有几十到几百公里，单张离线底图放大会糊成一片泥，
  // 反而看不清绘制内容；统一去掉影像，用中性底色当画布，让几何体本身成为主体。
  viewer.imageryLayers.removeAll()
  viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#101c26')

  viewer.camera.flyTo({
      // 原 1km 高度几乎贴着地表，除了一片糊掉的底图什么都看不到；30km 俯视才看得出
      // HTML 元素“钉”在地面某点并随相机移动这件事。
      destination: Cesium.Cartesian3.fromDegrees(118, 37, 30000), // 目标位置
      duration: 0  // 飞行时间（秒）
  })
  // ==================== 弹窗元素创建区域 ====================
  // 两个锚点各挂一张 HTML 卡片：一张常规白卡、一张告警卡。只看一张卡看不出
  // “HTML 元素跟着三维坐标跑”，两张不同位置的卡一起随相机移动才说明问题。
  const anchors = [
      { lon: 118, lat: 37, text: '监测点 118°E / 37°N', tone: 'normal' },
      { lon: 118.08, lat: 37.05, text: '告警 · 设备离线', tone: 'alert' },
  ]

  const makeCard = (text: string, tone: string) => {
      const el = document.createElement('div')
      Object.assign(el.style, {
          position: 'absolute',
          padding: '6px 10px',
          borderRadius: '6px',
          fontSize: '13px',
          fontWeight: 'bold',
          textAlign: 'center',
          whiteSpace: 'nowrap',
          maxWidth: '180px', // 原 100px 会把中英混排的坐标折成竖排
          transform: 'translate(-50%, -140%)', // 让卡片浮在锚点正上方，而不是压住锚点
          backgroundColor: tone === 'alert' ? 'rgba(198, 54, 54, 0.92)' : 'rgba(255, 255, 255, 0.92)',
          color: tone === 'alert' ? 'white' : '#101c26',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.45)',
          pointerEvents: 'none',
      })
      el.textContent = text
      return el
  }

  const cards = anchors.map((item) => {
      const el = makeCard(item.text, item.tone)
      viewer.container.appendChild(el)
      // 锚点本身画一个小点，否则卡片像凭空浮在空中
      viewer.entities.add({
          position: Cesium.Cartesian3.fromDegrees(item.lon, item.lat, 1),
          point: { pixelSize: 6, color: Cesium.Color.fromCssColorString('#ff5252'), outlineColor: Cesium.Color.WHITE, outlineWidth: 1 },
      })
      return { el, lon: item.lon, lat: item.lat }
  })

  // ==================== 弹窗更新逻辑区域 ====================
  function updateTrackInfoPosition() {
      for (const card of cards) {
          // 把三维经纬度投影成屏幕坐标，相机一动卡片就跟着动
          const windowCoord = Cesium.SceneTransforms.worldToWindowCoordinates(
              viewer.scene,
              Cesium.Cartesian3.fromDegrees(card.lon, card.lat, 1)
          )
          // 转到画布背面时投影结果为空，此时隐藏而不是贴到错误的屏幕位置
          if (windowCoord) {
              card.el.style.display = 'block'
              card.el.style.left = windowCoord.x + 'px'
              card.el.style.top = windowCoord.y + 'px'
          } else {
              card.el.style.display = 'none'
          }
      }
  }
  viewer.scene.preUpdate.addEventListener(updateTrackInfoPosition)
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
