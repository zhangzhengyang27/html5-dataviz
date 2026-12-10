<template>
  <CesiumExampleScene
    :viewer-options="viewerOptions"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import CesiumExampleScene from '@cesium-examples/CesiumExampleScene.vue'
import { GUI } from 'lil-gui'

let Cesium: any = null
let viewer: any = null
let gui: any = null
let globalHandler: any = null
let lineEntities: any[] = []
let tempLineEntity: any = null
let drawLinePositions: any[] = []
let distanceLabelEntity: any = null

const CONFIG = {
  point: {
    pixelSize: 10,
    color: null,
    outlineColor: null,
    outlineWidth: 1,
  },
  label: {
    font: '14px sans-serif',
    fillColor: null,
    outlineColor: null,
    outlineWidth: 2,
    style: null,
    verticalOrigin: null,
  },
  line: {
    width: 5,
    material: null,
    clampToGround: true,
  },
  tempLine: {
    width: 3,
    material: null,
    clampToGround: true,
  },
}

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

  CONFIG.point.color = Cesium.Color.YELLOW
  CONFIG.point.outlineColor = Cesium.Color.BLACK
  CONFIG.label.fillColor = Cesium.Color.WHITE
  CONFIG.label.outlineColor = Cesium.Color.BLACK
  CONFIG.label.style = Cesium.LabelStyle.FILL_AND_OUTLINE
  CONFIG.label.verticalOrigin = Cesium.VerticalOrigin.BOTTOM
  CONFIG.line.material = Cesium.Color.RED.withAlpha(1)
  CONFIG.tempLine.material = Cesium.Color.RED.withAlpha(0.5)

  // 干净画布：这一页的取景只有几十到几百公里，单张离线底图放大会糊成一片泥，
  // 反而看不清绘制内容；统一去掉影像，用中性底色当画布，让几何体本身成为主体。
  viewer.imageryLayers.removeAll()
  viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#101c26')

  viewer.camera.flyTo({
    duration: 2,
    // 原来停在 10km 高空，示例折线（北京—天津—沧州，约 390km）大半在画面外；
    // 退到 900km 并居中到折线中段，整条线带标注一次看全。
    destination: Cesium.Cartesian3.fromDegrees(116.8, 38.3, 900_000),
    orientation: {
      heading: Cesium.Math.toRadians(0),
      pitch: Cesium.Math.toRadians(-90),
      roll: 0,
    },
  })

  // 原页只有“点一下画一笔”的交互，未操作时画面就是一块空地；先铺一条示例折线，
  // 打开即可看到这个工具最终产出长什么样，再按 GUI 里的「绘制线」自己画。
  const demoPositions = Cesium.Cartesian3.fromDegreesArray([
    116.4074, 39.9042, 117.2, 39.13, 117.0, 36.65,
  ])
  const demoLine = viewer.entities.add({
    polyline: {
      positions: demoPositions,
      width: 4,
      material: Cesium.Color.fromCssColorString('#ff7043'),
    },
  })
  lineEntities.push(demoLine)
  let demoLength = 0
  for (let i = 1; i < demoPositions.length; i += 1) {
    demoLength += Cesium.Cartesian3.distance(demoPositions[i - 1], demoPositions[i])
  }
  const demoLabel = viewer.entities.add({
    position: Cesium.Cartesian3.midpoint(demoPositions[1], demoPositions[2], new Cesium.Cartesian3()),
    billboard: {
      image: customLabel(`示例折线 ${(demoLength / 1000).toFixed(0)} km`, '#d22629', 'white'),
      pixelOffset: new Cesium.Cartesian2(0, -20),
    },
  })
  lineEntities.push(demoLabel)

  gui = new GUI()
  const obj = {
    '绘制线': () => {
      clearLineEntities()
      initLineDrawing()
    },
  }
  for (const key in obj) gui.add(obj, key)
}

function clearLineEntities() {
  lineEntities.forEach((entity) => {
    viewer.entities.remove(entity)
  })
  lineEntities = []
  drawLinePositions.length = 0
  if (tempLineEntity) {
    viewer.entities.remove(tempLineEntity)
    tempLineEntity = null
  }
  if (distanceLabelEntity) {
    viewer.entities.remove(distanceLabelEntity)
    distanceLabelEntity = null
  }
  if (globalHandler) {
    globalHandler.destroy()
    globalHandler = null
  }
}

function initLineDrawing() {
  globalHandler = new Cesium.ScreenSpaceEventHandler(viewer.canvas)

  globalHandler.setInputAction(function (movement: any) {
    const cartesian = viewer.scene.pickPosition(movement.position)
    if (cartesian) {
      drawLinePositions.push(cartesian)
      const pointEntity = viewer.entities.add({
        position: cartesian,
        point: {
          pixelSize: CONFIG.point.pixelSize,
          color: CONFIG.point.color,
          outlineColor: CONFIG.point.outlineColor,
          outlineWidth: CONFIG.point.outlineWidth,
        },
        billboard: {
          image: customLabel(`${drawLinePositions.length}`, '#4ecb52', 'white'),
          pixelOffset: new Cesium.Cartesian2(0, -20),
        },
      })
      lineEntities.push(pointEntity)

      if (drawLinePositions.length >= 2) {
        const lineEntity = viewer.entities.add({
          polyline: {
            positions: [
              drawLinePositions[drawLinePositions.length - 2],
              drawLinePositions[drawLinePositions.length - 1],
            ],
            width: CONFIG.line.width,
            material: CONFIG.line.material,
            clampToGround: CONFIG.line.clampToGround,
          },
        })
        lineEntities.push(lineEntity)
        calculateAndDisplayDistance(
          drawLinePositions[drawLinePositions.length - 2],
          drawLinePositions[drawLinePositions.length - 1],
          drawLinePositions.length - 1
        )
      }
    } else {
      // 原稿用 alert 提示，会阻塞渲染循环；改为控制台告警
      console.warn('[drawLine] 点击位置不在地球表面，请点击有影像的区域')
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)

  globalHandler.setInputAction(function () {
    if (tempLineEntity) {
      viewer.entities.remove(tempLineEntity)
      tempLineEntity = null
    }
    if (distanceLabelEntity) {
      viewer.entities.remove(distanceLabelEntity)
      distanceLabelEntity = null
    }
    drawLinePositions = []
    if (globalHandler) {
      globalHandler.destroy()
      globalHandler = null
    }
  }, Cesium.ScreenSpaceEventType.RIGHT_CLICK)

  globalHandler.setInputAction(function (movement: any) {
    const cartesian = viewer.scene.pickPosition(movement.endPosition)
    if (cartesian && drawLinePositions.length > 0) {
      if (tempLineEntity) {
        tempLineEntity.polyline.positions = [
          drawLinePositions[drawLinePositions.length - 1],
          cartesian,
        ]
      } else {
        tempLineEntity = viewer.entities.add({
          polyline: {
            positions: [
              drawLinePositions[drawLinePositions.length - 1],
              cartesian,
            ],
            width: CONFIG.tempLine.width,
            material: CONFIG.tempLine.material,
            clampToGround: CONFIG.tempLine.clampToGround,
          },
        })
      }
      updateRealTimeDistance(drawLinePositions[drawLinePositions.length - 1], cartesian)
    }
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE)
}

function calculateAndDisplayDistance(point1: any, point2: any, index: any) {
  const distance = Cesium.Cartesian3.distance(point1, point2)
  const midPoint = Cesium.Cartesian3.midpoint(point1, point2, new Cesium.Cartesian3())
  const distanceEntity = viewer.entities.add({
    position: midPoint,
    billboard: {
      image: customLabel(`${distance.toFixed(2)} 米`, '#d22629', 'white'),
      pixelOffset: new Cesium.Cartesian2(0, -20),
    },
  })
  lineEntities.push(distanceEntity)
}

function updateRealTimeDistance(point1: any, point2: any) {
  const distance = Cesium.Cartesian3.distance(point1, point2)
  const midPoint = Cesium.Cartesian3.midpoint(point1, point2, new Cesium.Cartesian3())
  if (distanceLabelEntity) {
    distanceLabelEntity.position = midPoint
    distanceLabelEntity.label.text = `${distance.toFixed(2)} 米`
  } else {
    distanceLabelEntity = viewer.entities.add({
      position: midPoint,
      label: {
        text: `${distance.toFixed(2)} 米`,
        font: CONFIG.label.font,
        outlineColor: CONFIG.label.outlineColor,
        outlineWidth: CONFIG.label.outlineWidth,
        style: CONFIG.label.style,
        verticalOrigin: CONFIG.label.verticalOrigin,
        pixelOffset: new Cesium.Cartesian2(0, -15),
        scale: 1.1,
      },
    })
  }
}

function customLabel(text: any, bgColor: any, fontColor: any) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const textWidth = ctx.measureText(text).width
  canvas.width = textWidth + 20
  canvas.height = 20
  ctx.beginPath()
  ctx.roundRect(0, 0, canvas.width, canvas.height, 10)
  ctx.fillStyle = bgColor
  ctx.fill()
  ctx.font = '12px sans-serif'
  ctx.fillStyle = fontColor
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2)
  return canvas.toDataURL()
}

function onBeforeDispose() {
  if (viewer && !viewer.isDestroyed()) {
    clearLineEntities()
    viewer.entities.remove(distanceLabelEntity)
    distanceLabelEntity = null
  }
  if (gui) {
    gui.destroy()
    gui = null
  }
  Cesium = null
  viewer = null
}
</script>
