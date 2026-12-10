<template>
  <CesiumExampleScene
    :viewer-options="viewerOptions"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import CesiumExampleScene from '@cesium-examples/CesiumExampleScene.vue'
import { createOfflineBasemap } from '@cesium-examples/cesiumStageUtils'
import { GUI } from 'lil-gui'

const props = defineProps({
  example: {
    type: Object,
    default: () => ({})
  }
})

let gui: any = null
let Cesium: any = null
let viewer: any = null
let frustumPrimitive: any = null

function viewerOptions(Cesium: any) {
  return {
    animation: false,
    timeline: false,
    geocoder: false,
    homeButton: false,
    navigationHelpButton: false,
    baseLayerPicker: false,
    fullscreenButton: false,
    shouldAnimate: true,
    infoBox: false,
    selectionIndicator: false,
    sceneModePicker: false,
    shadows: false,
    baseLayer: createOfflineBasemap(Cesium),
  }
}

/**
 * 原版依赖 3147 行 ViewShedAnalyser 胶水脚本，迁移时没有一并带过来，
 * 这里用 Cesium 自带 PerspectiveFrustum + FrustumGeometry 做一个可交互的
 * 视锥体近似：能表达观察点、朝向、水平/垂直夹角、近远截面，也不再依赖全局类。
 *
 * 这是一个“视域体”示意，不是逐像素的遮挡分析；遮挡计算需要深度图/阴影贴图，
 * 那部分留在原版胶水脚本里，避免为了一个示例引入整套 3K 行运行时。
 */
async function onReady(ctx: any) {
  Cesium = ctx.cesium
  viewer = ctx.viewer

  const FILE_HOST = props.example?.globals?.FILE_HOST || '/external-examples/3d-file-server/'

  viewer.scene.globe.depthTestAgainstTerrain = true

  // house 自带建筑和地面，适合展示观察点与视锥的关系
  const tileset = await Cesium.Cesium3DTileset.fromUrl(FILE_HOST + '3dtiles/house/tileset.json')
  viewer.scene.primitives.add(tileset)

  const center = Cesium.Cartographic.fromCartesian(tileset.boundingSphere.center)!
  const lon = center.longitude
  const lat = center.latitude

  // 观察点放在建筑南侧上方，目标点放在建筑中心地面，视锥正好扫过建筑。
  // 高度/偏移压到几十米，避免视锥顶端被默认取景裁掉。
  const observer = Cesium.Cartesian3.fromRadians(lon, lat - 0.00002, 80)
  const target = Cesium.Cartesian3.fromRadians(lon, lat, 2)

  // 观察点抬高到屋顶上方，相机退到南侧看整栋建筑，视锥从空中落到目标点。
  viewer.camera.lookAt(
    tileset.boundingSphere.center,
    new Cesium.HeadingPitchRange(0, Cesium.Math.toRadians(-20), 350),
  )

  addPoint(observer, Cesium.Color.GOLD, '观察点')
  addPoint(target, Cesium.Color.RED, '观察目标')

  const state = {
    near: 1,
    far: 120,
    fov: 60,
    vAngle: 40,
    yaw: 0,
    pitch: 0,
    debug: true,
  }

  const up = viewer.scene.globe.ellipsoid.geodeticSurfaceNormal(observer, new Cesium.Cartesian3())

  function rotateVector(vector: any, axis: any, angle: number) {
    const q = Cesium.Quaternion.fromAxisAngle(axis, angle)
    const m = Cesium.Matrix3.fromQuaternion(q)
    return Cesium.Matrix3.multiplyByVector(m, vector, new Cesium.Cartesian3())
  }

  function getDirection() {
    let direction = Cesium.Cartesian3.normalize(
      Cesium.Cartesian3.subtract(target, observer, new Cesium.Cartesian3()),
      new Cesium.Cartesian3(),
    )
    direction = rotateVector(direction, up, Cesium.Math.toRadians(state.yaw))
    const right = Cesium.Cartesian3.normalize(
      Cesium.Cartesian3.cross(up, direction, new Cesium.Cartesian3()),
      new Cesium.Cartesian3(),
    )
    direction = rotateVector(direction, right, Cesium.Math.toRadians(state.pitch))
    return Cesium.Cartesian3.normalize(direction, direction)
  }

  function rebuildFrustum() {
    if (frustumPrimitive) {
      viewer.scene.primitives.remove(frustumPrimitive)
      frustumPrimitive = null
    }

    const direction = getDirection()
    const instances: any[] = []
    const rayColor = Cesium.Color.fromCssColorString('#38e8ff').withAlpha(0.35)
    // 近截面不是真正的裁剪面，只把射线起点从观察点前移，避免近处线段挤在一点。
    const rayStart = Cesium.Cartesian3.add(
      observer,
      Cesium.Cartesian3.multiplyByScalar(direction, state.near, new Cesium.Cartesian3()),
      new Cesium.Cartesian3(),
    )

    // 用射线扇面表达视域：比实心 FrustumGeometry 更直观，也能避开
    // Cesium 视锥局部坐标轴与相机朝向的细微差异。
    const horizontalSteps = 6
    const verticalSteps = 4
    for (let i = 0; i <= horizontalSteps; i++) {
      const yaw = Cesium.Math.toRadians(
        -state.fov / 2 + (state.fov * i) / horizontalSteps,
      )
      for (let j = 0; j <= verticalSteps; j++) {
        const pitch = Cesium.Math.toRadians(
          -state.vAngle / 2 + (state.vAngle * j) / verticalSteps,
        )

        let rayDirection = rotateVector(direction, up, yaw)
        const right = Cesium.Cartesian3.normalize(
          Cesium.Cartesian3.cross(up, rayDirection, new Cesium.Cartesian3()),
          new Cesium.Cartesian3(),
        )
        rayDirection = rotateVector(rayDirection, right, pitch)

        const endpoint = Cesium.Cartesian3.add(
          observer,
          Cesium.Cartesian3.multiplyByScalar(rayDirection, state.far, new Cesium.Cartesian3()),
          new Cesium.Cartesian3(),
        )

        instances.push(
          new Cesium.GeometryInstance({
            geometry: new Cesium.SimplePolylineGeometry({
              positions: [rayStart, endpoint],
            }),
            attributes: {
              color: Cesium.ColorGeometryInstanceAttribute.fromColor(rayColor),
            },
          }),
        )
      }
    }

    frustumPrimitive = viewer.scene.primitives.add(
      new Cesium.Primitive({
        geometryInstances: instances,
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true,
          translucent: true,
        }),
        asynchronous: false,
      }),
    )
    frustumPrimitive.show = state.debug
  }

  function addPoint(position: any, color: any, label: string) {
    return viewer.entities.add({
      position,
      point: { pixelSize: 12, color, outlineColor: Cesium.Color.WHITE, outlineWidth: 2 },
      label: {
        text: label,
        font: '13px sans-serif',
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        pixelOffset: new Cesium.Cartesian2(0, -22),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    })
  }

  rebuildFrustum()

  gui = new GUI({ title: '视域参数' })
  gui.add(state, 'near', 0.5, 10, 0.5).name('近截面').onChange(rebuildFrustum)
  gui.add(state, 'far', 10, 150, 5).name('远截面').onChange(rebuildFrustum)
  gui.add(state, 'fov', 30, 120, 1).name('水平夹角').onChange(rebuildFrustum)
  gui.add(state, 'vAngle', 20, 90, 1).name('垂直夹角').onChange(rebuildFrustum)
  gui.add(state, 'yaw', -60, 60, 1).name('水平旋转').onChange(rebuildFrustum)
  gui.add(state, 'pitch', -45, 45, 1).name('垂直旋转').onChange(rebuildFrustum)
  gui.add(state, 'debug').name('显示视锥').onChange((v: boolean) => {
    if (frustumPrimitive) frustumPrimitive.show = v
  })
}

function onBeforeDispose() {
  if (viewer && !viewer.isDestroyed()) {
    try {
      if (frustumPrimitive) viewer.scene.primitives.remove(frustumPrimitive)
      frustumPrimitive = null
      viewer.entities.removeAll()
    } catch (e) {}
  }
  Cesium = null
  viewer = null
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
