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

    animation: false,//是否创建动画小器件，左下角仪表    

    baseLayerPicker: false,//是否显示图层选择器，右上角图层选择按钮

    baseLayer: Cesium.ImageryLayer.fromProviderAsync(Cesium.ArcGisMapServerImageryProvider.fromUrl('https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer')),

    fullscreenButton: false,//是否显示全屏按钮，右下角全屏选择按钮

    timeline: false,//是否显示时间轴    

    infoBox: false,//是否显示信息框   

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

  viewer._cesiumWidget._creditContainer.style.display = "none"
  
  // 深度监测
  viewer.scene.globe.depthTestAgainstTerrain = true;
  
  // 干净画布：这一页的取景只有几十到几百公里，单张离线底图放大会糊成一片泥，
  // 反而看不清绘制内容；统一去掉影像，用中性底色当画布，让几何体本身成为主体。
  viewer.imageryLayers.removeAll()
  viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#101c26')

  var text = viewer.entities.add({
      name: '贴地',
      position: Cesium.Cartesian3.fromDegrees(-95.6, 39.9060534),
      point: {
          pixelSize: 5,
          color: Cesium.Color.RED,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          verticalOrigin: Cesium.VerticalOrigin.TOP,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
  
      },
      label: {
          text: '贴地',
          font: '14pt monospace',
          outlineWidth: 2,
          verticalOrigin: Cesium.VerticalOrigin.TOP,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          showBackground: true,
          backgroundColor: Cesium.Color.WHITE
      }
  });
  
  var world = viewer.entities.add({
      name: '不贴地',
      position: Cesium.Cartesian3.fromDegrees(-95.0, 39.9060534, 2000),
      point: {
          pixelSize: 5,
          color: Cesium.Color.RED,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
      },
      label: {
          text: '不贴地',
          font: '14pt monospace',
          outlineWidth: 2,
      }
  });
  
  // 自动计算贴地，需要等地形加载完方可
  function add() {
      // 三个标签分别演示“贴地 / 不贴地 / 自动算高度”，原本相隔 20° 经度且相机
      // 只飞到最西端，另外两个永远在画面外。这里把三点收到 0.6° 间距，从正上方
      // 400km 一次拍全，三种高度差异才看得出来（再近就只剩拉伸的离线贴图了）。
      viewer.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(-95.0, 39.9060534, 400000.0),
          duration: 2,
          orientation: {
              heading: 0,
              pitch: Cesium.Math.toRadians(-90), // 弧度制，别写 -90
              roll: 0.0
          },
          complete: () => {
              setTimeout(() => {
                  var cartographic = Cesium.Cartographic.fromDegrees(-94.4, 39.9060534, 10);
                  var posi = new Cesium.Cartographic(cartographic.longitude, cartographic.latitude)
                  var height = viewer.scene.globe.getHeight(posi)
  
                  var haha = viewer.entities.add({
                      name: '自动计算贴地',
                      position: Cesium.Cartesian3.fromDegrees(-94.4, 39.9060534, height + 0.1),
                      point: {
                          pixelSize: 5,
                          color: Cesium.Color.RED,
                          outlineColor: Cesium.Color.WHITE,
                          outlineWidth: 2,
                          verticalOrigin: Cesium.VerticalOrigin.TOP,
                          disableDepthTestDistance: Number.POSITIVE_INFINITY,
                      },
                      label: {
                          text: '自动计算贴地',
                          font: '14pt monospace',
                          outlineWidth: 2,
                          verticalOrigin: Cesium.VerticalOrigin.TOP,
                          disableDepthTestDistance: Number.POSITIVE_INFINITY,
                      }
                  });
              }, 1000)
          }
      });
  }
  
  
  
  
  // 修改值和属性
  text.label.text = '贴地文字'
  text.label.fillColor = Cesium.Color.RED
   // text.position =  Cesium.Cartesian3.fromDegrees(-100, 39.9060534)

  // 原稿定义了 add() 却从未调用，相机一直停在全球视角；这里显式执行
  add()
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
