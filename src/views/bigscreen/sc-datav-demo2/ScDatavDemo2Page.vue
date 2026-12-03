<!--
  sc-datav Demo2 - 暗色3D地图数据可视化大屏
  功能：展示暗色主题3D四川省地图，包含光束效果、飞线、圆锥地标、区域标签、扫光效果
  特点：
    - 使用 Three.js 渲染3D地图
    - 暗色主题背景 + 雾效
    - Bottom 底部旋转光环
    - Mirror 反射地板
    - Boundary 边界围墙 (自定义Shader)
    - BeamLight 粒子光束上升效果 (自定义Shader)
    - FlyLine 飞线动画 (纹理偏移)
    - Cones 圆锥体地标 + 光圈旋转
    - GeoTrail 省级边界追踪轨迹
    - CSS2DRenderer 区域名称标签 (入场动画完成后显示)
    - City hover 弹出效果 (scale lerp + cursor)
    - 入场动画 (相机移动 + 地图缩放 + opacity渐变)
    - ShaderMaterial 扫光效果
-->
<template>
  <div class="relative w-full h-screen bg-black overflow-hidden">
    <!-- Three.js 场景容器 -->
    <div ref="containerRef" class="absolute inset-0 w-full h-full"></div>

    <!-- 数据面板 -->
    <DataPanel ref="panelRef" />
  </div>
</template>

<script setup lang="ts">
// @ts-nocheck
import { onMounted, onUnmounted, shallowRef, ref, provide } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { MeshLineGeometry, MeshLineMaterial } from 'meshline'
import { geoMercator } from 'd3-geo'
import { gsap } from 'gsap'
import DataPanel from './components/DataPanel.vue'

// ==================== Refs & State ====================
const containerRef = shallowRef<HTMLDivElement | null>(null)
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let labelRenderer: CSS2DRenderer
let controls: OrbitControls
let animationId = 0
let clock: THREE.Clock

// 地图数据
const mapData = shallowRef<unknown>(null)
const outlineData = shallowRef<unknown>(null)

// 动画对象引用
let beamLightGroup: THREE.Group
let flyLineTexture: THREE.Texture
let coneMeshes: THREE.Mesh[] = []
let quanMeshes: THREE.Mesh[] = []
let shiftMaterials: THREE.ShaderMaterial[] = []
let mapGroup: THREE.Group
let animGroup: THREE.Group
let bottomRing: THREE.Mesh
let geoTrailPoints: THREE.Vector3[] = []
let geoTrailFollower: THREE.Object3D
let geoTrailMesh: THREE.Mesh
let cityGroups: { group: THREE.Group; vector3: THREE.Vector3; name: string }[] = []
let cityExtrusionMeshes: THREE.Mesh[] = []
let labelObjects: CSS2DObject[] = []

// 入场动画完成标志
let _mapPlayComplete = false

// 反射镜面相关
let mirrorPlane: Reflector
const panelRef = ref<InstanceType<typeof DataPanel> | null>(null)

// ==================== 城市联动数据 ====================
export interface CityData {
  总发电量: number
  累计增长率: number
  同比增长率: number
  用电量预测: number[]
  上半年发电情况: number[]
  电网设备数量: {
    线路: number
    长度: number
    变电站: number
    功率: number
    电缆: number
    电缆长度: number
    换流站: number
    换流功率: number
  }
  用电大市TOP5: number[]
  故障异常: Array<{
    序号: number
    故障事件: string
    异常次数: number
    报警次数: number
    是否解决: string
  }>
}

const selectedCity = ref('四川省')

const createCityData = (baseOutput: number): CityData => {
  const rand = (min: number, max: number) =>
    Math.round((Math.random() * (max - min) + min) * 100) / 100
  const deviceScale = baseOutput / 3000
  return {
    总发电量: Math.round(baseOutput * 100) / 100,
    累计增长率: rand(10, 45),
    同比增长率: rand(8, 35),
    用电量预测: Array.from(
      { length: 12 },
      (_, i) =>
        Math.round(
          (baseOutput * 0.3 + i * baseOutput * 0.05 + Math.random() * baseOutput * 0.1) * 100
        ) / 100
    ),
    上半年发电情况: Array.from(
      { length: 6 },
      (_, i) =>
        Math.round(
          (baseOutput * 0.12 + i * baseOutput * 0.02 + Math.random() * baseOutput * 0.05) * 100
        ) / 100
    ),
    电网设备数量: {
      线路: Math.round(30 * deviceScale + Math.random() * 20),
      长度: Math.round(1200 * deviceScale + Math.random() * 500),
      变电站: Math.round(15 * deviceScale + Math.random() * 10),
      功率: Math.round(1800 * deviceScale + Math.random() * 600),
      电缆: Math.round(40 * deviceScale + Math.random() * 30),
      电缆长度: Math.round(1500 * deviceScale + Math.random() * 600),
      换流站: Math.round(10 * deviceScale + Math.random() * 8),
      换流功率: Math.round(1100 * deviceScale + Math.random() * 400),
    },
    用电大市TOP5: [
      baseOutput,
      baseOutput * 0.6,
      baseOutput * 0.45,
      baseOutput * 0.35,
      baseOutput * 0.25,
    ].map((v) => Math.round(v * 100) / 100),
    故障异常: Array.from({ length: 20 }, (_, i) => ({
      序号: i + 1,
      故障事件: `故障${i + 1}`,
      异常次数: Math.round(Math.random() * 1000),
      报警次数: Math.round(Math.random() * 100),
      是否解决: i % 3 === 0 ? '处理中' : '已处理',
    })),
  }
}

const cityData = ref<Record<string, CityData>>({
  四川省: createCityData(16608),
  成都市: createCityData(2850),
  绵阳市: createCityData(920),
  德阳市: createCityData(780),
  宜宾市: createCityData(720),
  达州市: createCityData(650),
  泸州市: createCityData(580),
  乐山市: createCityData(540),
  南充市: createCityData(490),
  自贡市: createCityData(420),
  眉山市: createCityData(380),
  遂宁市: createCityData(360),
  内江市: createCityData(340),
  广安市: createCityData(320),
  广元市: createCityData(290),
  凉山彝族自治州: createCityData(480),
  攀枝花市: createCityData(410),
  雅安市: createCityData(260),
  资阳市: createCityData(240),
  巴中市: createCityData(210),
  阿坝藏族羌族自治州: createCityData(180),
  甘孜藏族自治州: createCityData(150),
})

provide('selectedCity', selectedCity)
provide('cityData', cityData)

// ==================== 加载地图数据 ====================
const loadMapData = async () => {
  try {
    const [mapRes, outlineRes] = await Promise.all([
      fetch('/sc-datav/assets/sc.json'),
      fetch('/sc-datav/assets/sc_outline.json'),
    ])
    mapData.value = await mapRes.json()
    outlineData.value = await outlineRes.json()
  } catch {
    // 地图数据加载失败时静默处理，mapData/outlineData 保持初始值
  }
}

// ==================== 场景初始化 ====================
const initScene = () => {
  if (!containerRef.value) return

  const width = containerRef.value.clientWidth
  const height = containerRef.value.clientHeight

  // 场景
  scene = new THREE.Scene()
  scene.background = new THREE.Color('#000000')
  scene.fog = new THREE.Fog(0x000000, 10, 30)

  // 相机
  camera = new THREE.PerspectiveCamera(70, width / height, 0.1, 100)
  camera.position.set(3, 20, 10)
  camera.lookAt(0, 0, 0)

  // 渲染器
  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  containerRef.value.appendChild(renderer.domElement)

  // CSS2D 渲染器
  labelRenderer = new CSS2DRenderer()
  labelRenderer.setSize(width, height)
  labelRenderer.domElement.style.position = 'absolute'
  labelRenderer.domElement.style.top = '0'
  labelRenderer.domElement.style.left = '0'
  labelRenderer.domElement.style.pointerEvents = 'none'
  containerRef.value.appendChild(labelRenderer.domElement)

  // 控制器
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.05
  controls.minDistance = 8
  controls.maxDistance = 20
  controls.enablePan = true
  controls.enableZoom = true
  controls.enableRotate = true
  controls.maxPolarAngle = 1.5
  controls.zoomSpeed = 0.3

  // 灯光（对齐源项目: ambient intensity=2, directional intensity=10 at [0,50,-50]）
  const ambientLight = new THREE.AmbientLight(0xffffff, 2)
  scene.add(ambientLight)

  const directionalLight = new THREE.DirectionalLight(0xffffff, 10)
  directionalLight.position.set(0, 50, -50)
  scene.add(directionalLight)

  // 时钟
  clock = new THREE.Clock()

  // 窗口调整
  window.addEventListener('resize', handleResize)
}

// ==================== 窗口调整 ====================
const handleResize = () => {
  if (!containerRef.value || !camera || !renderer) return
  const width = containerRef.value.clientWidth
  const height = containerRef.value.clientHeight
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
  labelRenderer.setSize(width, height)
  if (geoTrailMesh?.material instanceof MeshLineMaterial) {
    geoTrailMesh.material.resolution.set(width, height)
  }
}

// ==================== 扫光 ShaderMaterial (shiftMaterial) ====================
const createShiftMaterial = () => {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      time: { value: 0 },
      depth: { value: 1 },
      baseTopColor: { value: new THREE.Color('#8fc2ff') },
      baseBottomColor: { value: new THREE.Color('#10182c') },
      scanColor: { value: new THREE.Color('#8fc2ff') },
      opacity: { value: 0 },
    },
    vertexShader: `
      varying vec3 vPosition;
      varying vec3 vNormal;
      void main() {
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vPosition;
      uniform float time;
      uniform float depth;
      uniform vec3 baseTopColor;
      uniform vec3 baseBottomColor;
      uniform vec3 scanColor;
      uniform float opacity;

      void main() {
        float bandHeight = 0.45;
        float normalizedHeight = clamp(vPosition.z / depth, 0.0, 1.0);
        float progress = fract(time) * (1.0 + bandHeight) - bandHeight;
        float distance = (progress + bandHeight) - normalizedHeight;
        float belowHead = step(0.0, distance);

        float withinBand = clamp(1.0 - distance / bandHeight, 0.0, 1.0) * belowHead;
        float feather = smoothstep(0.0, 1.0, withinBand);
        float bandCore = pow(feather, 1.5);
        float bandEdge = smoothstep(0.0, 0.6, withinBand) * (1.0 - smoothstep(0.6, 1.0, withinBand));
        float scanStrength = (bandCore * 0.85 + bandEdge * 0.4);

        if (normalizedHeight < 0.001 || normalizedHeight > 0.999) {
          scanStrength = 0.0;
        }

        vec3 baseColor = mix(baseBottomColor, baseTopColor, normalizedHeight);
        vec3 scanned = mix(baseColor, scanColor, clamp(scanStrength, 0.0, 1.0));
        gl_FragColor = vec4(scanned, opacity);
      }
    `,
  })
}

// ==================== 边界围墙 Shader (boundaryMaterial) ====================
const createBoundaryMaterial = () => {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color('#8fc2ff') },
      uOpacity: { value: 0 },
      uDepth: { value: 3 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying float vHeight;

      void main() {
        vUv = uv;
        vNormal = normal;
        vHeight = position.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uDepth;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying float vHeight;

      void main() {
        if (vNormal.z == 1.0 || vNormal.z == -1.0 || vUv.y == 0.0) {
          discard;
        } else {
          float h = mix(1.0, 0.0, vHeight / uDepth);
          gl_FragColor = vec4(uColor, h * uOpacity);
        }
      }
    `,
  })
}

// ==================== 运动拖尾 (GeoTrail) ====================
// 对齐参考项目 @react-three/drei 的 <Trail>：使用 meshline 的 MeshLineGeometry + MeshLineMaterial
const createTrailMesh = (
  follower: THREE.Object3D,
  maxLength: number,
  width: number,
  color: THREE.Color,
  attenuation: (t: number) => number = (t) => t
) => {
  const geometry = new MeshLineGeometry()
  const material = new MeshLineMaterial({
    lineWidth: width,
    color,
    sizeAttenuation: 1,
    resolution: new THREE.Vector2(
      containerRef.value?.clientWidth ?? window.innerWidth,
      containerRef.value?.clientHeight ?? window.innerHeight
    ),
    transparent: true,
    opacity: 1,
  })
  material.depthTest = false
  material.depthWrite = false
  material.blending = THREE.AdditiveBlending

  const mesh = new THREE.Mesh(geometry, material)
  mesh.renderOrder = 12

  // 与 drei Trail 对齐：length * 10 个位置点，每帧 advance 一次
  const pointCount = maxLength * 10
  const initialPos = follower.position
  const points = new Float32Array(pointCount * 3)
  for (let i = 0; i < pointCount; i++) {
    points[i * 3 + 0] = initialPos.x
    points[i * 3 + 1] = initialPos.y
    points[i * 3 + 2] = initialPos.z
  }

  mesh.userData.update = () => {
    geometry.advance(follower.position)
  }

  geometry.setPoints(points, attenuation)

  return mesh
}

// ==================== 创建地图 ====================
const createMap = () => {
  if (!scene || !mapData.value || !outlineData.value) return

  const data = mapData.value as {
    features: Array<{
      properties: { name: string; centroid: [number, number]; center?: [number, number] }
      geometry: { coordinates: number[][][][] }
    }>
  }

  const outline = outlineData.value as {
    features: Array<{ geometry: { coordinates: number[][][] } }>
  }

  const projection = geoMercator().center(data.features[0].properties.centroid).translate([0, 0])

  // 计算 regions 和 boundary shapes + bbox
  const regions: {
    name: string
    center: THREE.Vector3
    points: THREE.Vector2[][]
  }[] = []
  const bbox = new THREE.Box2()
  let boundaryShapes: THREE.Shape[] = []

  const toV2 = (coord: number[]) => {
    const projected = projection(coord as [number, number])
    if (!projected || isNaN(projected[0]) || isNaN(projected[1])) return new THREE.Vector2(NaN, NaN)
    const pt = new THREE.Vector2(projected[0], -projected[1])
    bbox.expandByPoint(pt)
    return pt
  }

  const isValidVec2 = (v: THREE.Vector2) => !isNaN(v.x) && !isNaN(v.y)

  data.features.forEach((feature) => {
    const [x, y] = projection(
      (feature.properties.centroid ?? feature.properties.center) as [number, number]
    )!

    const points = feature.geometry.coordinates
      .reduce<THREE.Vector2[][]>(
        (pre, cur) => [
          ...pre,
          ...cur.map<THREE.Vector2[]>((coordinates) => coordinates.map(toV2).filter(isValidVec2)),
        ],
        []
      )
      .filter((arr) => arr.length >= 3)

    regions.push({
      name: feature.properties.name,
      center: new THREE.Vector3(x, -y),
      points,
    })
  })

  // 计算 boundary shapes（用于围墙）
  outline.features.forEach((feature) => {
    const shapes = feature.geometry.coordinates
      .map<THREE.Shape | null>((cur) => {
        const pts = cur
          .reduce<THREE.Vector2[]>((pre, coordinates) => [...pre, ...coordinates.map(toV2)], [])
          .filter(isValidVec2)
        if (pts.length < 3) return null
        return new THREE.Shape(pts)
      })
      .filter((s): s is THREE.Shape => s !== null)
    boundaryShapes = boundaryShapes.concat(shapes)
  })

  const width = bbox.max.x - bbox.min.x
  const height = bbox.max.y - bbox.min.y

  // ==================== 外层 group (旋转 + 缩放) ====================
  mapGroup = new THREE.Group()
  mapGroup.rotation.x = -Math.PI / 2
  mapGroup.scale.set(0.5, 0.5, 0.5)
  mapGroup.position.set(0, 0, 0)

  // 动画 group (入场动画控制)
  animGroup = new THREE.Group()
  animGroup.scale.set(1, 1, 0)
  animGroup.position.set(0, 0, -0.01)

  const depth = 1

  // 加载法线贴图
  const normalMap = new THREE.TextureLoader().load('/sc-datav/assets/sc_normal_map1.png', (tex) => {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  })

  // ==================== 创建每个城市 (City component) ====================
  data.features.forEach((_feature, idx) => {
    const region = regions[idx]
    if (!region) return

    const shapes = region.points.filter((e) => e.length >= 3).map((e) => new THREE.Shape(e))
    if (shapes.length === 0) return

    // ShapeGeometry（用于边界线）
    const shapeGeometry = new THREE.ShapeGeometry(shapes)

    // ExtrudeGeometry（try-catch 跳过退化形状）
    let extrudeGeometry: THREE.ExtrudeGeometry
    try {
      extrudeGeometry = new THREE.ExtrudeGeometry(shapes, {
        depth,
        bevelEnabled: false,
      })
      // 检查是否有 NaN 顶点
      const posAttr = extrudeGeometry.attributes.position
      if (!posAttr || posAttr.count === 0) return
      let hasNaN = false
      for (let i = 0; i < Math.min(posAttr.count, 5); i++) {
        if (isNaN(posAttr.getX(i)) || isNaN(posAttr.getY(i)) || isNaN(posAttr.getZ(i))) {
          hasNaN = true
          break
        }
      }
      if (hasNaN) {
        extrudeGeometry.dispose()
        return
      }
    } catch {
      return
    }

    // 自定义 UV 映射到 ExtrudeGeometry（对齐 ShapeBox）
    const extPos = extrudeGeometry.attributes.position
    const uvArr: number[] = []
    for (let i = 0; i < extPos.count; i++) {
      const px = extPos.getX(i)
      const py = extPos.getY(i)
      const u = (px - bbox.min.x) / width
      const v = (py - bbox.min.y) / height
      uvArr.push(u, v)
    }
    extrudeGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2))

    // 顶面材质（带法线贴图地形效果）
    const topMaterial = new THREE.MeshStandardMaterial({
      color: '#293b41',
      normalMap,
      normalScale: new THREE.Vector2(2, 2),
      metalness: 0.5,
      roughness: 0.7,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    })

    // 侧面扫光材质
    const shiftMat = createShiftMaterial()
    shiftMaterials.push(shiftMat)

    // City mesh
    const mesh = new THREE.Mesh(extrudeGeometry, [topMaterial, shiftMat])
    cityExtrusionMeshes.push(mesh)

    // City group (用于 hover 缩放)
    const cityGroup = new THREE.Group()
    cityGroup.add(mesh)

    // 边界线
    const edgesGeometry = new THREE.EdgesGeometry(shapeGeometry)
    const lineMaterial = new THREE.LineBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0,
    })
    const lineSegments = new THREE.LineSegments(edgesGeometry, lineMaterial)
    lineSegments.position.z = depth + 0.05
    cityGroup.add(lineSegments)

    // 区域名称标签
    const labelDiv = document.createElement('div')
    labelDiv.className = 'map-label'
    labelDiv.textContent = region.name
    const label = new CSS2DObject(labelDiv)
    label.position.set(region.center.x, region.center.y, depth + 0.2)
    label.visible = false // 入场动画完成后才显示
    labelObjects.push(label)
    cityGroup.add(label)

    // Hover 缩放向量
    const vector3 = new THREE.Vector3(1, 1, 1)

    // 保存 city group 引用用于动画
    cityGroups.push({ group: cityGroup, vector3, name: region.name })

    animGroup.add(cityGroup)
  })

  // ==================== 边界围墙 (Boundary) ====================
  const validBoundaryShapes = boundaryShapes.filter((s) => s.getPoints().length >= 3)
  if (validBoundaryShapes.length > 0) {
    const boundaryGroup = new THREE.Group()
    boundaryGroup.renderOrder = 11
    boundaryGroup.position.z = 1

    try {
      const boundaryGeometry = new THREE.ExtrudeGeometry(validBoundaryShapes, {
        depth: 3,
        bevelEnabled: false,
      })
      if (boundaryGeometry.attributes.position.count > 0) {
        const boundaryMaterial = createBoundaryMaterial()
        const boundaryMesh = new THREE.Mesh(boundaryGeometry, boundaryMaterial)
        boundaryGroup.add(boundaryMesh)
        animGroup.add(boundaryGroup)
      }
    } catch {
      // 跳过无效的 boundary shapes
    }
  }

  // ==================== 省级边界线 + 流动光带 (GeoTrail) ====================
  outline.features.forEach((feature) => {
    const coords = feature.geometry.coordinates[0] as number[][]
    const points = coords
      .map((coord) => {
        const projected = projection(coord as [number, number])
        if (!projected || isNaN(projected[0]) || isNaN(projected[1])) return null
        return new THREE.Vector3(projected[0], -projected[1], 0)
      })
      .filter((p): p is THREE.Vector3 => p !== null)

    if (points.length < 2) return

    geoTrailPoints = points

    // 跟随式拖尾：与参考项目 @react-three/drei 的 <Trail> 对齐
    const trailGroup = new THREE.Group()
    trailGroup.position.z = 1.1
    trailGroup.renderOrder = 12
    animGroup.add(trailGroup)

    geoTrailFollower = new THREE.Group()
    geoTrailFollower.position.copy(points[points.length - 1])
    trailGroup.add(geoTrailFollower)

    geoTrailMesh = createTrailMesh(
      geoTrailFollower,
      10,
      3,
      new THREE.Color(5, 25, 25),
      (t) => t * t
    )
    trailGroup.add(geoTrailMesh)
  })

  // ==================== 圆锥体地标 + 光圈 (Cones) ====================
  const coneGroup = new THREE.Group()
  coneGroup.position.z = 1
  coneGroup.renderOrder = 5

  const coneGeometry = new THREE.ConeGeometry(0.3, 0.5, 4)
  const coneMaterial = new THREE.MeshBasicMaterial({
    color: 0x8fc2ff,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  })

  const quanTexture = new THREE.TextureLoader().load('/sc-datav/assets/guangquan01.png')
  const quanGeometry = new THREE.PlaneGeometry(0.8, 0.8)
  const quanMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    color: 0x8fc2ff,
    alphaMap: quanTexture,
    opacity: 1,
    depthTest: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  })

  regions.forEach((region) => {
    const cone = new THREE.Mesh(coneGeometry, coneMaterial)
    cone.position.set(region.center.x, region.center.y, 0.3)
    cone.rotation.x = -Math.PI / 2
    cone.userData = { dir: 1 }
    coneGroup.add(cone)
    coneMeshes.push(cone)

    const quan = new THREE.Mesh(quanGeometry, quanMaterial)
    quan.position.set(region.center.x, region.center.y, 0)
    coneGroup.add(quan)
    quanMeshes.push(quan)
  })

  animGroup.add(coneGroup)

  // ==================== 飞线 (FlyLine) ====================
  if (regions.length >= 2) {
    const flyLineGroup = new THREE.Group()
    flyLineGroup.position.z = 1.1
    flyLineGroup.renderOrder = 10

    const centerPoint = regions[0].center

    const textureLoader = new THREE.TextureLoader()
    flyLineTexture = textureLoader.load('/sc-datav/assets/fly_line.png', (tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping
      tex.repeat.set(0.5, 2)
    })

    regions.forEach((region) => {
      const point = region.center
      if (point.equals(centerPoint)) return

      const midPoint = new THREE.Vector3()
        .addVectors(centerPoint, point)
        .multiplyScalar(0.5)
        .setZ(5)

      const curve = new THREE.QuadraticBezierCurve3(centerPoint, midPoint, point)
      const tubeGeometry = new THREE.TubeGeometry(curve, 32, 0.1, 2, false)
      const material = new THREE.MeshBasicMaterial({
        transparent: true,
        color: 0x8fc2ff,
        fog: false,
        map: flyLineTexture,
        opacity: 0,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      })

      const mesh = new THREE.Mesh(tubeGeometry, material)
      flyLineGroup.add(mesh)
    })

    animGroup.add(flyLineGroup)
  }

  mapGroup.add(animGroup)

  // ==================== Center top 等价: 计算包围盒, 顶面对齐 Y=0 ====================
  mapGroup.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(animGroup)
  const worldTop = new THREE.Vector3(0, box.max.y, 0)
  // animGroup 在 mapGroup 的局部空间中, 需要转回 mapGroup 局部
  mapGroup.worldToLocal(worldTop)
  // 对齐顶部到 Y=0.2, 与原始 demo2 的 <Center top> + position-y={0.2} 一致
  mapGroup.position.y = 0.2 - worldTop.y

  scene.add(mapGroup)

  // ==================== 底部旋转光环 (Bottom) ====================
  const quan1Tex = new THREE.TextureLoader().load('/sc-datav/assets/quan1.png')
  const bottomGroup = new THREE.Group()
  bottomGroup.rotation.x = -Math.PI / 2
  bottomGroup.position.y = -0.01

  const bottomGeo = new THREE.PlaneGeometry(16, 16)
  const bottomMat = new THREE.MeshBasicMaterial({
    transparent: true,
    map: quan1Tex,
    color: '#8fc2ff',
    opacity: 1,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  bottomRing = new THREE.Mesh(bottomGeo, bottomMat)
  bottomGroup.add(bottomRing)
  scene.add(bottomGroup)

  // ==================== 反射地板 (Mirror) ====================
  const containerWidth = containerRef.value?.clientWidth ?? window.innerWidth
  const containerHeight = containerRef.value?.clientHeight ?? window.innerHeight
  mirrorPlane = new Reflector(new THREE.PlaneGeometry(100, 100), {
    clipBias: 0.003,
    textureWidth: Math.floor(containerWidth * 0.5),
    textureHeight: Math.floor(containerHeight * 0.5),
    color: 0x011024,
    shader: {
      name: 'BrightReflectorShader',
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
      },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 vUv;
        void main() {
          vUv = textureMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 color;
        uniform sampler2D tDiffuse;
        varying vec4 vUv;
        void main() {
          vec4 base = texture2DProj(tDiffuse, vUv);
          vec3 reflected = base.rgb * 1.4;
          gl_FragColor = vec4(color * 0.35 + reflected * 0.75, 1.0);
        }
      `,
    },
  })
  mirrorPlane.rotation.x = -Math.PI / 2
  mirrorPlane.position.y = -0.02
  scene.add(mirrorPlane)

  // ==================== 光束效果 (BeamLight) ====================
  createBeamLights()

  // ==================== 入场动画 ====================
  playEntranceAnimation()
}

// ==================== 创建光束效果 ====================
const createBeamLights = () => {
  beamLightGroup = new THREE.Group()
  const range = 20

  const beamVertexShader = `
    varying vec2 vUv;
    varying vec3 vPosition;

    void main() {
      vUv = uv;
      vPosition = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `

  const beamFragmentShader = `
    uniform vec3 uColor;
    uniform float uOpacity;
    varying vec2 vUv;

    void main() {
      float strength = 1.0 - abs(vUv.x - 0.5) * 2.0;
      strength = pow(strength, 2.0);

      float verticalFade = sin(vUv.y * 3.14159);
      verticalFade = pow(verticalFade, 0.5);

      float brightness = strength * verticalFade * (0.6 + 0.4);

      vec3 finalColor = uColor * brightness * 2.0;
      gl_FragColor = vec4(finalColor, brightness * uOpacity);
    }
  `

  const geometry = new THREE.CylinderGeometry(0.03, 0.03, 1, 6, 1, true)

  for (let i = 0; i < 20; i++) {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(0x8fc2ff) },
        uOpacity: { value: 0.5 + Math.random() * 0.2 },
      },
      vertexShader: beamVertexShader,
      fragmentShader: beamFragmentShader,
    })

    const beam = new THREE.Mesh(geometry, material)
    beam.position.set(
      (Math.random() - 0.5) * range,
      5 - Math.random() * 5,
      (Math.random() - 0.5) * range
    )
    beam.scale.set(1, 2.0 + Math.random() * 4.0, 1)
    beam.userData = {
      speed: 2 + Math.random(),
      resetHeight: 10 + Math.random() * 20,
    }

    beamLightGroup.add(beam)
  }

  scene.add(beamLightGroup)
}

// ==================== 入场动画 ====================
const playEntranceAnimation = () => {
  const tl = gsap.timeline()

  // 相机从远处移动到近处
  tl.to(camera.position, {
    x: -2,
    y: 7,
    z: 10,
    duration: 2.5,
    ease: 'circ.out',
    onComplete: () => {
      _mapPlayComplete = true
      // 显示标签
      labelObjects.forEach((label) => {
        label.visible = true
      })
      // 触发面板弹入动画
      panelRef.value?.restartAnimations()
    },
  })

  // 地图缩放和位移
  tl.to(animGroup.position, { x: 0, y: 0, z: 0, duration: 1 }, 2.5)
  tl.to(animGroup.scale, { x: 1, y: 1, z: 1, duration: 1, ease: 'circ.out' }, 2.5)

  // 材质 opacity 渐变（ShaderMaterial 需要同步 uniform）
  animGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material]
      materials.forEach((mat) => {
        if (mat instanceof THREE.ShaderMaterial) {
          if ('opacity' in mat.uniforms) {
            tl.to(mat.uniforms.opacity, { value: 1, duration: 1, ease: 'circ.out' }, 2.5)
          }
          if ('uOpacity' in mat.uniforms) {
            tl.to(mat.uniforms.uOpacity, { value: 0.2, duration: 1, ease: 'circ.out' }, 2.5)
          }
        } else if ('opacity' in mat) {
          tl.to(mat, { opacity: 1, duration: 1, ease: 'circ.out' }, 2.5)
        }
      })
    }
  })
}

// ==================== GeoTrail 时间引用 ====================
let geoT = 0

// ==================== 渲染循环 ====================
const animate = () => {
  animationId = requestAnimationFrame(animate)
  const delta = clock.getDelta()

  controls.update()

  // 更新 BeamLight 粒子
  if (beamLightGroup) {
    const range = 20
    beamLightGroup.children.forEach((beam) => {
      beam.position.y += beam.userData.speed * delta
      if (beam.position.y > beam.userData.resetHeight) {
        beam.position.x = (Math.random() - 0.5) * range
        beam.position.z = (Math.random() - 0.5) * range
        beam.position.y = 1 - Math.random() * 5
        beam.scale.y = 2.0 + Math.random() * 1.0
      }
    })
  }

  // 更新飞线纹理偏移
  if (flyLineTexture) {
    flyLineTexture.offset.x -= delta / 5
  }

  // 更新圆锥体动画
  coneMeshes.forEach((cone) => {
    cone.rotation.y += delta
    const currentZ = cone.position.z
    if (currentZ >= 1) {
      cone.userData.dir = -1
      cone.position.z = 1
    }
    if (currentZ <= 0) {
      cone.userData.dir = 1
      cone.position.z = 0
    }
    const dir = cone.userData.dir ?? 1
    cone.position.z += (dir * delta) / 2
  })

  // 更新光圈旋转
  quanMeshes.forEach((quan) => {
    quan.rotation.z += delta + 0.02
  })

  // 更新扫光 shader
  shiftMaterials.forEach((mat) => {
    mat.uniforms.time.value += delta / 3
  })

  // 更新底部旋转光环
  if (bottomRing) {
    bottomRing.rotation.z += delta / 5
  }

  // 更新 City hover/选中 缩放 + 悬浮
  cityGroups.forEach(({ group, vector3 }) => {
    group.scale.lerp(vector3, 0.1)
    // 悬浮感：hover/选中 时上升
    const targetZ = (group.userData.targetZ as number | undefined) ?? 0
    group.position.lerp(new THREE.Vector3(group.position.x, group.position.y, targetZ), 0.1)
  })

  // 更新 GeoTrail（与参考项目 geoTrail.tsx 对齐：沿离散边界点移动 follower，拖尾自动记录历史位置）
  if (geoTrailFollower && geoTrailPoints.length > 0) {
    geoT += delta / 10
    const total = geoTrailPoints.length
    const idx = Math.floor(geoT * total) % total
    const p = geoTrailPoints[idx]
    if (p) {
      geoTrailFollower.position.set(p.x, p.y, p.z)
    }
    if (geoTrailMesh && typeof geoTrailMesh.userData.update === 'function') {
      geoTrailMesh.userData.update()
    }
  }
  // Reflector 内部 onBeforeRender 会自动处理反射渲染
  renderer.render(scene, camera)
  labelRenderer.render(scene, camera)
}

// 清理用的额外回调
let extraCleanups: Array<() => void> = []

// ==================== 城市点击高亮 ====================
const onCityClick = (cityName: string) => {
  if (selectedCity.value === cityName) return
  selectedCity.value = cityName

  cityGroups.forEach(({ group, vector3, name }) => {
    if (name === cityName) {
      vector3.set(1.1, 1.1, 1.5)
      group.userData.targetZ = 0.8
    } else {
      vector3.set(1, 1, 1)
      group.userData.targetZ = 0
    }
  })
}

// ==================== Hover 与点击事件 ====================
const setupHover = () => {
  if (!containerRef.value || !renderer) return

  const raycaster = new THREE.Raycaster()
  const mouse = new THREE.Vector2()
  let hoveredCityGroup: THREE.Group | null = null

  const onMouseMove = (event: MouseEvent) => {
    if (!containerRef.value) return
    const rect = containerRef.value.getBoundingClientRect()
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

    raycaster.setFromCamera(mouse, camera)

    // 还原之前 hover 的城市
    if (hoveredCityGroup) {
      const found = cityGroups.find((c) => c.group === hoveredCityGroup)
      if (found) {
        found.vector3.setZ(1)
        found.group.userData.targetZ = selectedCity.value === found.name ? 0.8 : 0
      }
      hoveredCityGroup = null
      document.body.style.cursor = 'auto'
    }

    // 仅检测城市挤出体，不检测其他对象
    const intersects = raycaster.intersectObjects(cityExtrusionMeshes, false)
    if (intersects.length > 0) {
      let current: THREE.Object3D | null = intersects[0].object
      while (current && current !== animGroup) {
        const found = cityGroups.find((c) => c.group === current)
        if (found) {
          found.vector3.setZ(1.5)
          found.group.userData.targetZ = 0.3
          hoveredCityGroup = current as THREE.Group
          document.body.style.cursor = 'pointer'
          break
        }
        current = current.parent
      }
    }
  }

  const onClick = (event: MouseEvent) => {
    if (!containerRef.value) return
    const rect = containerRef.value.getBoundingClientRect()
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

    raycaster.setFromCamera(mouse, camera)

    // 仅检测城市挤出体，不检测其他对象
    const intersects = raycaster.intersectObjects(cityExtrusionMeshes, false)
    if (intersects.length > 0) {
      let current: THREE.Object3D | null = intersects[0].object
      while (current && current !== animGroup) {
        const found = cityGroups.find((c) => c.group === current)
        if (found) {
          onCityClick(found.name)
          break
        }
        current = current.parent
      }
    }
  }

  renderer.domElement.addEventListener('mousemove', onMouseMove)
  renderer.domElement.addEventListener('click', onClick)
  extraCleanups.push(() => {
    renderer.domElement.removeEventListener('mousemove', onMouseMove)
    renderer.domElement.removeEventListener('click', onClick)
  })
}

// ==================== 清理 ====================
const cleanup = () => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
  extraCleanups.forEach((fn) => fn())
  extraCleanups = []
  window.removeEventListener('resize', handleResize)
  controls.dispose()
  renderer.dispose()
  if (flyLineTexture) {
    flyLineTexture.dispose()
  }
  if (mirrorPlane) {
    mirrorPlane.dispose()
  }
  scene.traverse((object) => {
    const mesh = object as THREE.Mesh
    if (mesh.geometry) {
      mesh.geometry.dispose()
    }
    if (mesh.material) {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      materials.forEach((mat) => mat.dispose())
    }
  })
  const labelElements = containerRef.value?.querySelectorAll('.map-label')
  labelElements?.forEach((el) => el.remove())
}

// ==================== 初始化 ====================
onMounted(async () => {
  initScene()
  await loadMapData()
  createMap()
  setupHover()
  animate()
})

onUnmounted(() => {
  cleanup()
})
</script>

<style>
.map-label {
  pointer-events: none;
  width: max-content;
  color: #ffffff;
  font-size: 12px;
  padding: 2px 6px;
  background: rgba(16, 24, 44, 0.6);
  border-radius: 2px;
  white-space: nowrap;
  text-shadow: 0 0 4px rgba(143, 194, 255, 0.5);
}
</style>
