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

let Cesium: any = null
let viewer: any = null
let entities: any[] = []
let hud: HTMLDivElement | null = null
let hudRows: Record<string, HTMLElement> = {}

const viewerOptions = {
  animation: false,
  baseLayerPicker: false,
  fullscreenButton: false,
  geocoder: false,
  homeButton: false,
  infoBox: false, // 信息框关闭，改用页面内 HUD 展示拾取结果
  navigationHelpButton: false,
  sceneModePicker: false,
  selectionIndicator: true, // 选中实体时显示 Cesium 自带的绿色选中框
  timeline: false,
  baseLayer: false,
}

/** 拾取演示用的对象，名称/id 都要可读，HUD 才有内容可显示 */
const CITY_MARKS = [
  { name: '北京站点', id: 'city-beijing', lon: 116.39, lat: 39.9, color: '#ff6b6b' },
  { name: '上海站点', id: 'city-shanghai', lon: 121.47, lat: 31.23, color: '#4dd2ff' },
  { name: '广州站点', id: 'city-guangzhou', lon: 113.28, lat: 23.13, color: '#ffd166' },
]

function onReady(ctx: any) {
  Cesium = ctx.cesium
  viewer = ctx.viewer

  viewer.imageryLayers.add(createOfflineBasemap(Cesium))

  hud = createHud(viewer.container)

  CITY_MARKS.forEach((city) => {
    entities.push(
      viewer.entities.add({
        name: city.name,
        id: city.id,
        position: Cesium.Cartesian3.fromDegrees(city.lon, city.lat, 12000),
        point: {
          pixelSize: 12,
          color: Cesium.Color.fromCssColorString(city.color),
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          // 关闭深度测试，点不会被地形/地球背面遮住，远视角也能点中
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: city.name,
          font: '13px sans-serif',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -22),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      }),
    )
  })

  // 面：用四个角点围出华北区域，点击面会命中 polygon 实体
  entities.push(
    viewer.entities.add({
      name: '华北区域面',
      id: 'area-north-china',
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArray([110.0, 41.5, 118.5, 41.2, 119.2, 36.6, 111.0, 36.2]),
        material: Cesium.Color.fromCssColorString('#38bdf8').withAlpha(0.35),
        outline: true,
        outlineColor: Cesium.Color.fromCssColorString('#7dd3fc'),
        height: 0,
      },
    }),
  )

  // 线：带发光的航线
  entities.push(
    viewer.entities.add({
      name: '京沪航线',
      id: 'route-beijing-shanghai',
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray([116.39, 39.9, 118.8, 36.2, 121.47, 31.23]),
        width: 6,
        material: new Cesium.PolylineGlowMaterialProperty({
          glowPower: 0.25,
          color: Cesium.Color.fromCssColorString('#ffd166'),
        }),
        clampToGround: false,
      },
    }),
  )

  // 体：立体楼和信号塔，演示 box / cylinder 的拾取
  entities.push(
    viewer.entities.add({
      name: '天津立体楼',
      id: 'building-tianjin',
      position: Cesium.Cartesian3.fromDegrees(117.2, 39.13, 60000),
      box: {
        dimensions: new Cesium.Cartesian3(60000, 60000, 120000),
        material: Cesium.Color.fromCssColorString('#a78bfa').withAlpha(0.85),
        outline: true,
        outlineColor: Cesium.Color.WHITE.withAlpha(0.6),
      },
    }),
  )

  entities.push(
    viewer.entities.add({
      name: '石家庄信号塔',
      id: 'tower-shijiazhuang',
      position: Cesium.Cartesian3.fromDegrees(114.5, 38.04, 40000),
      cylinder: {
        length: 80000,
        topRadius: 6000,
        bottomRadius: 18000,
        material: Cesium.Color.fromCssColorString('#34d399').withAlpha(0.85),
        outline: true,
        outlineColor: Cesium.Color.WHITE.withAlpha(0.5),
      },
    }),
  )

  // 悬停：只改鼠标样式 + HUD 的“悬停”行，不做负担重的材质替换
  viewer.screenSpaceEventHandler.setInputAction((movement: any) => {
    const picked = viewer.scene.pick(movement.endPosition)
    const name = picked?.id?.name || picked?.id?.id
    viewer.container.style.cursor = name ? 'pointer' : 'default'
    setHudRow('hover', name ? String(name) : '—')
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE)

  // 左键：选中实体（Cesium 画绿色选中框）+ 输出坐标与对象信息
  viewer.screenSpaceEventHandler.setInputAction((event: any) => {
    const picked = viewer.scene.pick(event.position)
    const entity = picked?.id
    const hasEntity = Cesium.defined(entity) && typeof entity?.name === 'string'

    // selectedEntity 会让 Cesium 在实体外包一层选中框，比自己改材质更通用
    viewer.selectedEntity = hasEntity ? entity : undefined
    setHudRow('selected', hasEntity ? `${entity.name}（${entity.id}）` : '空白处')
    setHudRow('type', hasEntity ? describeEntity(entity) : '—')

    const cartesian = pickCartesian(viewer, event.position)
    if (cartesian) {
      const cartographic = Cesium.Cartographic.fromCartesian(cartesian)
      setHudRow('lon', `${Cesium.Math.toDegrees(cartographic.longitude).toFixed(4)}°`)
      setHudRow('lat', `${Cesium.Math.toDegrees(cartographic.latitude).toFixed(4)}°`)
      setHudRow('height', `${cartographic.height.toFixed(0)} m`)
    } else {
      setHudRow('lon', '—')
      setHudRow('lat', '—')
      setHudRow('height', '—')
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)

  // 双击：飞到选中的实体，演示 flyTo(entity) 的取景
  viewer.screenSpaceEventHandler.setInputAction((event: any) => {
    const picked = viewer.scene.pick(event.position)
    const entity = picked?.id
    if (Cesium.defined(entity) && typeof entity?.name === 'string') viewer.flyTo(entity)
  }, Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK)

  // 视野覆盖华北到华南，五个对象都能看到
  viewer.camera.flyTo({
    // 垂直俯视才能把华北到华南（23°N~41.5°N）一次性装进一屏：
    // 斜视会把南端推到画面外，广州站点就永远点不到。
    destination: Cesium.Cartesian3.fromDegrees(113.5, 32.2, 3_200_000),
    orientation: {
      heading: 0,
      pitch: Cesium.Math.toRadians(-90),
      roll: 0,
    },
    duration: 1.2,
  })
}

/** 拾取地表坐标：优先 pickPosition，失败时退回椭球面交点 */
function pickCartesian(viewerInstance: any, position: any) {
  const picked = viewerInstance.scene.pickPositionSupported
    ? viewerInstance.scene.pickPosition(position)
    : undefined
  if (Cesium.defined(picked)) return picked
  return viewerInstance.camera.pickEllipsoid(position, viewerInstance.scene.globe.ellipsoid)
}

/** 把实体包含的图形类型翻译成中文，HUD 用 */
function describeEntity(entity: any) {
  const types: Array<[string, string]> = [
    ['point', '点'],
    ['label', '文字'],
    ['polygon', '面'],
    ['polyline', '线'],
    ['box', '立方体'],
    ['cylinder', '圆柱'],
  ]
  const hit = types.filter(([key]) => Cesium.defined(entity[key]))
  return hit.length ? hit.map(([, label]) => label).join(' + ') : '实体'
}

/** 页面内 HUD：替掉原稿的 alert()，避免阻塞渲染循环 */
function createHud(container: HTMLElement) {
  const root = document.createElement('div')
  root.dataset.hud = 'pick' // 供冒烟脚本读取
  root.style.cssText = [
    'position:absolute',
    'top:14px',
    'right:14px',
    'width:250px',
    'padding:12px 14px',
    'border-radius:10px',
    'background:rgba(8,18,30,0.82)',
    'border:1px solid rgba(125,211,252,0.35)',
    'color:#e2f2ff',
    'font:12px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
    'z-index:20',
    'pointer-events:none',
    'backdrop-filter:blur(6px)',
  ].join(';')

  const title = document.createElement('div')
  title.textContent = '拾取演示'
  title.style.cssText = 'font-size:13px;font-weight:600;color:#7dd3fc;margin-bottom:8px;'
  root.appendChild(title)

  const hint = document.createElement('div')
  hint.textContent = '左键选中实体 · 悬停高亮 · 双击定位'
  hint.style.cssText = 'color:#93b6cf;margin-bottom:8px;font-size:11px;'
  root.appendChild(hint)

  hudRows = {}
  ;[
    ['hover', '悬停'],
    ['selected', '选中'],
    ['type', '图形'],
    ['lon', '经度'],
    ['lat', '纬度'],
    ['height', '高度'],
  ].forEach(([key, label]) => {
    const row = document.createElement('div')
    row.dataset.row = key
    row.style.cssText = 'display:flex;gap:8px;'
    const name = document.createElement('span')
    name.textContent = label
    name.style.cssText = 'color:#7e9ab0;flex:0 0 36px;'
    const value = document.createElement('span')
    value.textContent = '—'
    value.style.cssText = 'color:#e6f6ff;word-break:break-all;'
    row.append(name, value)
    root.appendChild(row)
    hudRows[key] = value
  })

  container.appendChild(root)
  return root
}

function setHudRow(key: string, text: string) {
  const row = hudRows[key]
  if (row) row.textContent = text
}

function onBeforeDispose() {
  if (viewer && !viewer.isDestroyed()) {
    viewer.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK)
    viewer.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.MOUSE_MOVE)
    viewer.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK)
    viewer.selectedEntity = undefined
    viewer.container.style.cursor = 'default'
    entities.forEach((entity) => {
      viewer.entities.remove(entity)
    })
  }
  hud?.remove()
  hud = null
  hudRows = {}
  entities = []
  Cesium = null
  viewer = null
}
</script>
