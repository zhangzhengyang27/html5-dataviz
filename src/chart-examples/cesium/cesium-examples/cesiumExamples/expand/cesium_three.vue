<template>
  <CesiumExampleScene
    :viewer-options="viewerOptions"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import CesiumExampleScene from '@cesium-examples/CesiumExampleScene.vue'
import { ION_TOKEN, ION_HINT_TEXT, mountOnlineServiceHint } from '@cesium-examples/cesium-examples/cesiumConstants.js'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'

const props = defineProps({
  example: {
    type: Object,
    default: () => ({})
  }
})

let Cesium: any = null
let viewer: any = null
let rafId: any = null
let renderer: any = null
let pickHandler: any = null
let hud: HTMLDivElement | null = null
let hudPick: HTMLElement | null = null
let resizeHandler: (() => void) | null = null

const CENTER_WGS84 = [115.73, 40.55]
const TERRAIN_FOLLOW = { scale: 120, offset: 5, intervalMs: 1500 }
const FUSION_CONFIG = {
  pulse: { speed: 1.8, min: 0.7, max: 1.35 },
  ring: { radius: 14, speed: 0.9 },
  rotate: 0.35,
  fly: { speed: 0.22, radius: 0.22 }
}

const viewerOptions = {
  baseLayerPicker: false,
  imageryProvider: false,
  infoBox: false,
  animation: false,
  timeline: false,
  useDefaultRenderLoop: false
}

async function onReady(ctx: any) {
  Cesium = ctx.cesium
  viewer = ctx.viewer

  const FILE_HOST = props.example?.globals?.FILE_HOST || "/external-examples/3d-file-server/"

  const Y_UP_TO_Z_UP = Cesium.Matrix4.fromRotationTranslation(
    Cesium.Matrix3.fromRotationX(Cesium.Math.PI_OVER_TWO)
  )

  const url = 'https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer'
  const layer = Cesium.ImageryLayer.fromProviderAsync(
    Cesium.ArcGisMapServerImageryProvider.fromUrl(url)
  )
  viewer.imageryLayers.add(layer)

  // Ion 在线地形只是增强：无自配 token（Build 自带默认 token 已过期）时降级椭球面，
  // three 双引擎部分不受影响
  if (ION_TOKEN) {
    Cesium.Ion.defaultAccessToken = ION_TOKEN
    viewer.terrainProvider = await Cesium.createWorldTerrainAsync({
      requestWaterMask: true,
      requestVertexNormals: true
    })
  } else {
    mountOnlineServiceHint(ctx.viewer?.container, ION_HINT_TEXT)
  }

  // 锚点/卫星点原本在 2.5km、4.2km 高空，近景机位下会比整个 Three 场景还大；
  // 降到贴近地面的高度，让 Cesium 实体和 Three 模型处在同一视觉尺度。
  const centerCartesian = Cesium.Cartesian3.fromDegrees(CENTER_WGS84[0], CENTER_WGS84[1], 900)

  viewer.fusionEntities = {
    anchor: viewer.entities.add({
      id: 'fusion-anchor',
      position: centerCartesian,
      point: {
        pixelSize: 10,
        color: Cesium.Color.fromCssColorString('#58d5ff'),
        outlineColor: Cesium.Color.fromCssColorString('#0a2238'),
        outlineWidth: 2,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      },
      label: {
        text: 'Fusion Core',
        fillColor: Cesium.Color.fromCssColorString('#7fe7ff'),
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -18),
        scale: 0.75,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      }
    }),
    orbit: viewer.entities.add({
      id: 'fusion-orbit',
      position: new Cesium.CallbackProperty((time: any, result: any) => {
        const seconds = Cesium.JulianDate.secondsDifference(time, viewer.clock.startTime)
        const angle = seconds * 0.34
        const lon = CENTER_WGS84[0] + Math.cos(angle) * 0.18
        const lat = CENTER_WGS84[1] + Math.sin(angle) * 0.12
        return Cesium.Cartesian3.fromDegrees(lon, lat, 700, Cesium.Ellipsoid.WGS84, result)
      }, false),
      point: {
        pixelSize: 8,
        color: Cesium.Color.fromCssColorString('#ffbe4d'),
        outlineColor: Cesium.Color.fromCssColorString('#5b2e00'),
        outlineWidth: 2,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      }
    })
  }

  viewer.scene.globe.depthTestAgainstTerrain = true
  viewer.scene.globe.enableLighting = true
  viewer.scene.highDynamicRange = true
  viewer.scene.fxaa = true
  viewer.scene.postProcessStages.fxaa.enabled = true
  viewer.scene.skyAtmosphere.show = true
  viewer.scene.fog.enabled = true
  viewer.clock.shouldAnimate = true
  viewer.clock.multiplier = 1

  // 原机位 42km 高空 + -60°，整个双引擎场景只有几十像素；降到 3km、-37°，
  // 约 4km 外的取景刚好装下 120 倍缩放后的模型、光环和流光。
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(CENTER_WGS84[0], CENTER_WGS84[1] - 0.035, 3000),
    orientation: { heading: Cesium.Math.toRadians(0), pitch: Cesium.Math.toRadians(-37), roll: 0 }
  })

  initThree(viewer, FILE_HOST, Y_UP_TO_Z_UP)
}

function initThree(viewerInstance: any, FILE_HOST: any, Y_UP_TO_Z_UP: any) {
  const canvas = viewerInstance.scene.canvas
  const gl = viewerInstance.scene.context._gl
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, canvas.clientWidth / canvas.clientHeight, 1, 100000000)
  renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  renderer.autoClear = false
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)

  const clock = new THREE.Clock()
  const raycaster = new THREE.Raycaster()
  const pointerNdc = new THREE.Vector2()
  pickHandler = new Cesium.ScreenSpaceEventHandler(viewerInstance.scene.canvas)
  const scratchThreeCartesian = new Cesium.Cartesian3()
  const pickState = { activeThree: null, activeCesium: null, previousCesiumColor: null, previousCesiumPixelSize: null }

  const worldRoot = new THREE.Group()
  // 初始高度必须贴地：无 Ion token 时 sampleTerrainMostDetailed 取不到地形，
  // 原稿的 3200m 初值会一直保留，整个 Three 场景悬在 3km 高空、反而落到相机身后。
  placeObjectOnEarth(worldRoot, CENTER_WGS84[0], CENTER_WGS84[1], 5, TERRAIN_FOLLOW.scale, Y_UP_TO_Z_UP)
  scene.add(worldRoot)

  startTerrainFollow(viewerInstance, worldRoot, CENTER_WGS84[0], CENTER_WGS84[1], TERRAIN_FOLLOW, Y_UP_TO_Z_UP)
  loadFusionModel(worldRoot, FILE_HOST)
  hud = createFusionHud(viewerInstance.container)
  hudPick = hud.querySelector('[data-role=pick]') as HTMLElement | null

  const box = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), new THREE.MeshStandardMaterial({
    color: 0x66ccff, emissive: 0x0f3d55, emissiveIntensity: 0.9, metalness: 0.2, roughness: 0.35
  }))
  box.userData.label = 'three-box-1'
  box.userData.pickable = true
  // 模型归一到 ~9 单位宽并居中，方块必须让开中轴，否则会插进东京街区里
  box.position.set(-9, 1.5, 3)
  worldRoot.add(box)

  const box2 = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 8), new THREE.MeshStandardMaterial({
    color: 0xff4040, emissive: 0x801010, emissiveIntensity: 1.1, metalness: 0.1, roughness: 0.4
  }))
  box2.userData.label = 'three-box-2'
  box2.userData.pickable = true
  box2.position.y = 1
  box2.position.x += 6
  worldRoot.add(box2)

  const coreBeam = createCoreBeam(14, 0.8)
  worldRoot.add(coreBeam)

  const scanRing = createScanRing(FUSION_CONFIG.ring.radius)
  scanRing.rotation.x = Math.PI / 2
  scanRing.position.y = 0.15
  worldRoot.add(scanRing)

  const lineA = createFlowLine([
    new THREE.Vector3(-14, 0, -4),
    new THREE.Vector3(-7, 7, 2),
    new THREE.Vector3(3, 4, 0),
    new THREE.Vector3(12, 0, 5)
  ], '#5bd6ff', FUSION_CONFIG.fly.radius)
  lineA.userData.label = 'fusion-flow-a'
  lineA.userData.pickable = true
  worldRoot.add(lineA)

  const lineB = createFlowLine([
    new THREE.Vector3(10, 0, -8),
    new THREE.Vector3(4, 5, -2),
    new THREE.Vector3(-4, 5, 4),
    new THREE.Vector3(-11, 0, 9)
  ], '#ffb66e', FUSION_CONFIG.fly.radius * 0.85)
  lineB.userData.label = 'fusion-flow-b'
  lineB.userData.pickable = true
  worldRoot.add(lineB)

  scene.fog = new THREE.Fog(0x0b1a2a, 6000, 42000) // 1 单位 = 1 米，6000~42000 米才有空气感

  const keyLight = new THREE.DirectionalLight(0xa8d8ff, 1.6)
  keyLight.position.set(1, 2, 1)
  scene.add(keyLight)

  const fillLight = new THREE.AmbientLight(0x7aa4d6, 0.55)
  scene.add(fillLight)

  // 半球光补天光/地面反射，模型细节在暗色地表上才不会糊成剪影
  const hemiLight = new THREE.HemisphereLight(0xbfe3ff, 0x2a1d10, 1.1)
  scene.add(hemiLight)

  // 背面暖色轮廓光，把装置边缘从棕色地表里拉出来
  const rimLight = new THREE.DirectionalLight(0xffb066, 0.9)
  rimLight.position.set(-1, 0.6, -1)
  scene.add(rimLight)

  pickHandler.setInputAction((movement: any) => {
    const position = movement.position
    const threePick = pickThreeObject(position, renderer, camera, scene, raycaster, pointerNdc)
    const cesiumPick = viewerInstance.scene.pick(position)
    const winner = resolveUnifiedPick(position, threePick, cesiumPick, viewerInstance, scratchThreeCartesian)

    if (winner === 'three' && threePick) {
      setThreeHighlight(threePick.object, pickState)
      setCesiumHighlight(null, pickState)
    } else if (winner === 'cesium') {
      setThreeHighlight(null, pickState)
      setCesiumHighlight(resolvePickedCesiumEntity(cesiumPick), pickState)
    } else {
      setThreeHighlight(null, pickState)
      setCesiumHighlight(null, pickState)
      if (hudPick) hudPick.textContent = '空白处'
    }

    if (threePick || cesiumPick) {
      const threeName = threePick?.object?.userData?.label || threePick?.object?.name || 'unnamed-three-object'
      const cesiumName = cesiumPick?.id?.id || cesiumPick?.id?.name || cesiumPick?.primitive?.constructor?.name || 'unknown-cesium-target'
      const winnerText = winner === 'three' ? 'Three.js 对象' : winner === 'cesium' ? 'Cesium 实体' : '未命中'
      if (hudPick) {
        hudPick.textContent = `${winnerText}：${winner === 'three' ? threeName : cesiumName}`
      }
      console.log('[UnifiedPick]', { three: threePick ? threeName : null, cesium: cesiumPick ? cesiumName : null, winner })
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)

  viewerInstance.scene.postRender.addEventListener(() => {
    const elapsed = getFusionTimeSeconds(viewerInstance, clock)
    animateFusion(elapsed, box, box2, scanRing, [lineA, lineB], coreBeam)
    syncCesiumThree(camera, viewerInstance)
    renderer.resetState()
    renderer.render(scene, camera)
  })

  function render() {
    viewerInstance.render()
    rafId = requestAnimationFrame(render)
  }

  function onResize() {
    viewerInstance.resize()
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    camera.aspect = canvas.clientWidth / canvas.clientHeight
    camera.updateProjectionMatrix()
  }

  resizeHandler = onResize
  window.addEventListener('resize', onResize)
  render()
}

function loadFusionModel(worldRoot: any, FILE_HOST: any) {
  const dracoLoader = new DRACOLoader().setDecoderPath(FILE_HOST + 'js/three/draco/')
  new GLTFLoader()
    .setDRACOLoader(dracoLoader)
    .load(
      '/external-examples/3d-file-server/files/model/LittlestTokyo.glb',
      (gltf) => {
        const model = gltf.scene
        // 原稿写死 0.015，LittlestTokyo 实际只有几十厘米高，放进 120 倍缩放的场景里
        // 等于看不见。这里按包围盒自适应归一到 ~9 个场景单位（约 1km），
        // 换任何尺度的 glb 都不用再手调倍率。
        model.updateMatrixWorld(true)
        const rawBounds = new THREE.Box3().setFromObject(model)
        const rawSize = rawBounds.getSize(new THREE.Vector3())
        const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1
        const TARGET_SIZE = 9
        model.scale.multiplyScalar(TARGET_SIZE / maxDim)
        model.rotation.y = Math.PI * 0.35
        model.updateMatrixWorld(true)
        // 居中并落地：先按缩放后的包围盒把模型移回原点，再抬到地面之上
        const bounds = new THREE.Box3().setFromObject(model)
        model.position.x -= (bounds.min.x + bounds.max.x) / 2
        model.position.z -= (bounds.min.z + bounds.max.z) / 2
        if (Number.isFinite(bounds.min.y)) model.position.y -= bounds.min.y
        model.traverse((obj) => {
          if (!(obj as THREE.Mesh).isMesh) return
          obj.userData.pickable = true
          obj.userData.label = obj.userData.label || obj.name || 'littlest-tokyo'
          obj.castShadow = false
          obj.receiveShadow = false
        })
        worldRoot.add(model)
      },
      undefined,
      (error) => console.error('[LittlestTokyoLoadError]', error)
    )
}

function startTerrainFollow(viewerInstance: any, object3D: any, lon: any, lat: any, options: any, Y_UP_TO_Z_UP: any) {
  let syncing: boolean = false
  let lastSync: number = 0

  const sync = async () => {
    if (syncing) return
    syncing = true
    try {
      const samples = [Cesium.Cartographic.fromDegrees(lon, lat)]
      const [cartographic] = await Cesium.sampleTerrainMostDetailed(viewerInstance.terrainProvider, samples)
      const terrainHeight = Number.isFinite(cartographic?.height) ? cartographic.height : 0
      placeObjectOnEarth(object3D, lon, lat, terrainHeight + options.offset, options.scale, Y_UP_TO_Z_UP)
    } catch (error) {
      console.warn('[TerrainFollowWarn]', error)
    } finally {
      syncing = false
    }
  }

  sync()
  viewerInstance.scene.postRender.addEventListener(() => {
    const now = Date.now()
    if (now - lastSync < options.intervalMs) return
    lastSync = now
    sync()
  })
}

function createScanRing(radius: any) {
  // 环宽从 0.4R 收到 0.06R：宽环叠在棕色地表上会糊成一条土黄色带，
  // 细环才读得出“扫描线”。depthTest 关掉，避免被 Ellipsoid 深度面切掉。
  const geometry = new THREE.RingGeometry(radius * 0.965, radius, 160)
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    // rotation.x = +90° 会把环的法线翻向下，默认 FrontSide 从上方看等于背面剔除，
    // 环会整块消失；这里必须双面。
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#3fd2ff') } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColor;
      void main() {
        vec2 p = vUv - 0.5;
        float d = length(p) * 2.0;
        // RingGeometry 的 uv 覆盖 0~1.4 的方形包围盒，环体落在 d≈0.94~1.0；
        // 原式 smoothstep(1.0, 0.2, d) 在环体处趋近 0，等于把环整个擦掉了。
        float inner = smoothstep(0.90, 0.955, d);
        float outer = 1.0 - smoothstep(0.985, 1.03, d);
        float wave = 0.5 + 0.5 * sin((d - uTime * ${FUSION_CONFIG.ring.speed.toFixed(1)}) * 26.0);
        float alpha = inner * outer * (0.16 + wave * 0.34);
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  })
  return new THREE.Mesh(geometry, material)
}

function createFlowLine(points: any, color: any, radius: any) {
  const curve = new THREE.CatmullRomCurve3(points)
  const geometry = new THREE.TubeGeometry(curve, 140, radius, 12, false)
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uSpeed: { value: FUSION_CONFIG.fly.speed }, uColor: { value: new THREE.Color(color) } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uSpeed;
      uniform vec3 uColor;
      void main() {
        float head = fract(uTime * uSpeed);
        float distA = abs(vUv.x - head);
        float distB = 1.0 - distA;
        float dist = min(distA, distB);
        float tail = smoothstep(0.26, 0.0, dist);
        float body = 0.07;
        float alpha = max(body, tail) * 0.92;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  })
  return new THREE.Mesh(geometry, material)
}

function createCoreBeam(height: any, radius: any) {
  // 开口圆柱 + 向上衰减的加色片元，做出从地面升起的光柱（顶端完全透明）。
  // 参数是 Three 场景单位：worldRoot 整体再乘 120，18 单位 ≈ 2.1km 高。
  const geometry = new THREE.CylinderGeometry(radius * 0.35, radius, height, 48, 1, true)
  geometry.translate(0, height / 2, 0)
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#9fe9ff') } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColor;
      void main() {
        // uv.y=1 在顶端：越往上越淡；再叠一层向上流动的亮斑
        float fade = pow(1.0 - vUv.y, 1.6);
        float flow = 0.6 + 0.4 * sin((vUv.y * 6.0) - uTime * 1.4);
        gl_FragColor = vec4(uColor, fade * flow * 0.42);
      }
    `
  })
  return new THREE.Mesh(geometry, material)
}

function animateFusion(elapsed: any, box: any, box2: any, scanRing: any, flowLines: any, coreBeam?: any) {
  box.rotation.y = elapsed * FUSION_CONFIG.rotate
  box2.rotation.z = elapsed * (FUSION_CONFIG.rotate * 1.35)
  const pulse = (Math.sin(elapsed * FUSION_CONFIG.pulse.speed) + 1) * 0.5
  const emissive = THREE.MathUtils.lerp(FUSION_CONFIG.pulse.min, FUSION_CONFIG.pulse.max, pulse)
  if (box.material?.emissiveIntensity !== undefined) box.material.emissiveIntensity = emissive
  if (box2.material?.emissiveIntensity !== undefined) box2.material.emissiveIntensity = emissive * 1.1
  scanRing.scale.setScalar(0.9 + pulse * 0.25)
  scanRing.material.uniforms.uTime.value = elapsed
  if (coreBeam) coreBeam.material.uniforms.uTime.value = elapsed
  flowLines.forEach((line: any, i: any) => { line.material.uniforms.uTime.value = elapsed + i * 0.8 })
}

function pickThreeObject(position: any, rendererInstance: any, camera: any, scene: any, raycaster: any, pointerNdc: any) {
  const width = rendererInstance.domElement.clientWidth
  const height = rendererInstance.domElement.clientHeight
  pointerNdc.x = position.x / width * 2 - 1
  pointerNdc.y = -(position.y / height) * 2 + 1
  raycaster.setFromCamera(pointerNdc, camera)
  const intersections = raycaster.intersectObjects(scene.children, true)
  return intersections.find((item: any) => item.object.userData.pickable)
}

function resolveUnifiedPick(position: any, threePick: any, cesiumPick: any, viewerInstance: any, scratchThreeCartesian: any) {
  if (!threePick && !cesiumPick) return null
  if (threePick && !cesiumPick) return 'three'
  if (!threePick && cesiumPick) return 'cesium'
  const cameraPos = viewerInstance.camera.positionWC
  scratchThreeCartesian.x = threePick.point.x
  scratchThreeCartesian.y = threePick.point.y
  scratchThreeCartesian.z = threePick.point.z
  const threeDistance = Cesium.Cartesian3.distance(cameraPos, scratchThreeCartesian)
  let cesiumDistance = Number.POSITIVE_INFINITY
  if (viewerInstance.scene.pickPositionSupported) {
    const pickedPosition = viewerInstance.scene.pickPosition(position)
    if (Cesium.defined(pickedPosition)) cesiumDistance = Cesium.Cartesian3.distance(cameraPos, pickedPosition)
  }
  return threeDistance <= cesiumDistance ? 'three' : 'cesium'
}

/** 双引擎场景的说明面板：讲清 canvas 共享关系 + 回显统一拾取结果 */
function createFusionHud(container: HTMLElement) {
  const root = document.createElement('div')
  root.style.cssText = [
    'position:absolute',
    'left:14px',
    'bottom:14px',
    'width:232px',
    'padding:12px 14px',
    'border-radius:10px',
    'background:rgba(8,18,30,0.82)',
    'border:1px solid rgba(125,211,252,0.32)',
    'color:#e2f2ff',
    'font:12px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
    'z-index:20',
    'pointer-events:none',
    'backdrop-filter:blur(6px)',
  ].join(';')

  const title = document.createElement('div')
  title.textContent = 'Cesium + Three.js 双引擎'
  title.style.cssText = 'font-size:13px;font-weight:600;color:#7dd3fc;margin-bottom:6px;'
  root.appendChild(title)

  // 说明两者共用一张 WebGL canvas，因此深度/相机必须逐帧同步
  const desc = document.createElement('div')
  desc.textContent = '共用同一张 canvas：Cesium 画地球，Three.js 画聚变装置，逐帧同步相机矩阵。'
  desc.style.cssText = 'color:#93b6cf;font-size:11px;margin-bottom:8px;'
  root.appendChild(desc)

  const pickRow = document.createElement('div')
  pickRow.style.cssText = 'display:flex;gap:8px;'
  const pickLabel = document.createElement('span')
  pickLabel.textContent = '拾取'
  pickLabel.style.cssText = 'color:#7e9ab0;flex:0 0 30px;'
  const pickValue = document.createElement('span')
  pickValue.dataset.role = 'pick'
  pickValue.textContent = '点击场景试试'
  pickValue.style.cssText = 'color:#ffe08a;word-break:break-all;'
  pickRow.append(pickLabel, pickValue)
  root.appendChild(pickRow)

  container.appendChild(root)
  return root
}

function resolvePickedCesiumEntity(cesiumPick: any) {
  if (!cesiumPick?.id) return null
  if (!cesiumPick.id.point) return null
  return cesiumPick.id
}

function setThreeHighlight(object: any, state: any) {
  if (state.activeThree?.userData.baseScale) state.activeThree.scale.copy(state.activeThree.userData.baseScale)
  state.activeThree = null
  if (!object) return
  if (!object.userData.baseScale) object.userData.baseScale = object.scale.clone()
  object.scale.copy(object.userData.baseScale).multiplyScalar(1.15)
  state.activeThree = object
}

function setCesiumHighlight(entity: any, state: any) {
  if (state.activeCesium?.point && state.previousCesiumColor && state.previousCesiumPixelSize !== null) {
    state.activeCesium.point.color = new Cesium.ConstantProperty(state.previousCesiumColor)
    state.activeCesium.point.pixelSize = new Cesium.ConstantProperty(state.previousCesiumPixelSize)
  }
  state.activeCesium = null
  state.previousCesiumColor = null
  state.previousCesiumPixelSize = null
  if (!entity?.point) return
  const previousColor = entity.point.color?.getValue(Cesium.JulianDate.now()) || Cesium.Color.WHITE
  const previousSize = entity.point.pixelSize?.getValue(Cesium.JulianDate.now()) || 8
  state.previousCesiumColor = Cesium.Color.clone(previousColor)
  state.previousCesiumPixelSize = previousSize
  state.activeCesium = entity
  entity.point.color = new Cesium.ConstantProperty(Cesium.Color.fromCssColorString('#fff173'))
  entity.point.pixelSize = new Cesium.ConstantProperty(previousSize + 4)
}

function getFusionTimeSeconds(viewerInstance: any, fallbackClock: any) {
  const now = viewerInstance.clock.currentTime
  const start = viewerInstance.clock.startTime
  const seconds = Cesium.JulianDate.secondsDifference(now, start)
  if (Number.isFinite(seconds) && seconds >= 0) return seconds
  return fallbackClock.getElapsedTime()
}

function placeObjectOnEarth(object3D: any, lon: any, lat: any, height = 0, scale = 1, Y_UP_TO_Z_UP: any) {
  const origin = Cesium.Cartesian3.fromDegrees(lon, lat, height)
  const enuMatrix = Cesium.Transforms.eastNorthUpToFixedFrame(origin)
  const scaleMatrix = Cesium.Matrix4.fromUniformScale(scale)
  const orientedMatrix = Cesium.Matrix4.multiply(enuMatrix, Y_UP_TO_Z_UP, new Cesium.Matrix4())
  const worldMatrix = Cesium.Matrix4.multiply(orientedMatrix, scaleMatrix, new Cesium.Matrix4())
  object3D.matrixAutoUpdate = false
  object3D.matrix.set(
    worldMatrix[0], worldMatrix[4], worldMatrix[8], worldMatrix[12],
    worldMatrix[1], worldMatrix[5], worldMatrix[9], worldMatrix[13],
    worldMatrix[2], worldMatrix[6], worldMatrix[10], worldMatrix[14],
    worldMatrix[3], worldMatrix[7], worldMatrix[11], worldMatrix[15]
  )
}

function syncCesiumThree(camera: any, viewerInstance: any) {
  camera.fov = Cesium.Math.toDegrees(viewerInstance.camera.frustum.fovy)
  camera.matrixAutoUpdate = false
  const cvm = viewerInstance.camera.viewMatrix
  const civm = viewerInstance.camera.inverseViewMatrix
  camera.matrixWorld.set(
    civm[0], civm[4], civm[8], civm[12],
    civm[1], civm[5], civm[9], civm[13],
    civm[2], civm[6], civm[10], civm[14],
    civm[3], civm[7], civm[11], civm[15]
  )
  camera.matrixWorldInverse.set(
    cvm[0], cvm[4], cvm[8], cvm[12],
    cvm[1], cvm[5], cvm[9], cvm[13],
    cvm[2], cvm[6], cvm[10], cvm[14],
    cvm[3], cvm[7], cvm[11], cvm[15]
  )
  camera.updateProjectionMatrix()
}

function onBeforeDispose() {
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler)
    resizeHandler = null
  }
  hud?.remove()
  hud = null
  hudPick = null
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
  if (pickHandler && !pickHandler.isDestroyed()) {
    pickHandler.destroy()
    pickHandler = null
  }
  if (renderer) {
    renderer.dispose()
    renderer = null
  }
  if (viewer && !viewer.isDestroyed()) {
    try {
      viewer.entities.removeAll()
    } catch (e) {}
  }
  Cesium = null
  viewer = null
}
</script>
