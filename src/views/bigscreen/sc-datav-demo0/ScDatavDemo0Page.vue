<!--
  sc-datav Demo0 - 3D四川地图数据可视化大屏
  参考 /Users/xiaoye/Desktop/sc-datav-main/src/pages/Demo0
  功能：3D四川省地图、飞线动画、扫光效果、数据面板
-->
<template>
  <div class="relative w-full h-screen bg-[#26282a] overflow-hidden">
    <!-- Three.js 场景容器 -->
    <div ref="containerRef" class="absolute inset-0 w-full h-full"></div>

    <!-- 数据面板 -->
    <DataPanel @toggle-map-style="toggleMapStyle" />
  </div>
</template>

<script setup lang="ts">
// @ts-nocheck
import { ref, onMounted, onUnmounted, shallowRef, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js'
import { geoMercator } from 'd3-geo'
import { gsap } from 'gsap'
import DataPanel from './components/DataPanel.vue'

// 状态
const newStyle = ref(false)

// Three.js 场景
const containerRef = shallowRef<HTMLDivElement | null>(null)
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let labelRenderer: CSS2DRenderer
let controls: OrbitControls
let animationId = 0
let mapGroup: THREE.Group | null = null
let regionLinesGroup: THREE.Group | null = null
const regionLabels: CSS2DObject[] = []
let baseMapMaterials: THREE.MeshStandardMaterial[] = []

// 地图数据
const mapData = shallowRef<unknown>(null)
const outlineData = shallowRef<unknown>(null)

// 切换地图样式
const toggleMapStyle = () => {
  newStyle.value = !newStyle.value
}

// 应用地图样式（旧样式显示区域边界线，新样式隐藏边界线、抬高标签并启用置换贴图）
const applyMapStyle = () => {
  if (regionLinesGroup) {
    regionLinesGroup.visible = !newStyle.value
  }
  regionLabels.forEach((label) => {
    label.position.z = newStyle.value ? 0.6 : 0.2
  })
  baseMapMaterials.forEach((mat) => {
    if (newStyle.value) {
      mat.displacementMap = displacementTexture
      mat.displacementScale = 0.3
    } else {
      mat.displacementMap = null
      mat.displacementScale = 0
    }
    mat.needsUpdate = true
  })
}

let displacementTexture: THREE.Texture | null = null

watch(newStyle, applyMapStyle)

// 加载地图数据
const loadMapData = async () => {
  try {
    const [mapRes, outlineRes] = await Promise.all([
      fetch('/sc-datav/assets/sc.json'),
      fetch('/sc-datav/assets/sc_outline.json'),
    ])
    mapData.value = await mapRes.json()
    outlineData.value = await outlineRes.json()
  } catch {
    // 静默处理加载失败
  }
}

// 初始化场景
const initScene = () => {
  if (!containerRef.value) return

  const width = containerRef.value.clientWidth
  const height = containerRef.value.clientHeight

  // 场景
  scene = new THREE.Scene()
  scene.background = new THREE.Color('#26282a')

  // 相机
  camera = new THREE.PerspectiveCamera(70, width / height, 0.1, 1000)
  camera.position.set(0, 10, 15)
  camera.lookAt(0, 0, 0)

  // WebGL 渲染器
  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  containerRef.value.appendChild(renderer.domElement)

  // CSS2D 渲染器（用于区域名称标签）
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
  controls.minDistance = 10
  controls.maxDistance = 20
  controls.maxPolarAngle = 1.5
  controls.zoomSpeed = 0.3
  controls.enablePan = true
  controls.enableZoom = true
  controls.enableRotate = true

  // 灯光
  const ambientLight = new THREE.AmbientLight(0xffffff, 2)
  scene.add(ambientLight)

  const pointLight = new THREE.PointLight(0xffffff, 1000, 50)
  pointLight.position.set(-5, 20, 0)
  scene.add(pointLight)

  // 网格（与参考 Demo0 一致：水平铺在地平面，单元尺寸 0.3 级别）
  const gridHelper = new THREE.GridHelper(60, 200, 0x7fe5a8, 0x6f6f6f)
  gridHelper.rotation.x = Math.PI / 2
  gridHelper.position.y = -0.2
  gridHelper.material = new THREE.LineBasicMaterial({
    color: 0x6f6f6f,
    vertexColors: false,
  })
  scene.add(gridHelper)

  // 星空背景
  const starsGeometry = new THREE.BufferGeometry()
  const starsMaterial = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.08,
    transparent: true,
    opacity: 0.8,
    sizeAttenuation: true,
    fog: false,
  })
  const starsVertices: number[] = []
  for (let i = 0; i < 1000; i++) {
    const r = 40 + Math.random() * 40
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    const x = r * Math.sin(phi) * Math.cos(theta)
    const y = r * Math.sin(phi) * Math.sin(theta)
    const z = r * Math.cos(phi)
    starsVertices.push(x, y, z)
  }
  starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3))
  const stars = new THREE.Points(starsGeometry, starsMaterial)
  stars.userData.speed = 2
  scene.add(stars)

  // 窗口调整
  window.addEventListener('resize', handleResize)
}

// 处理窗口调整
const handleResize = () => {
  if (!containerRef.value || !camera || !renderer) return

  const width = containerRef.value.clientWidth
  const height = containerRef.value.clientHeight

  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
  labelRenderer.setSize(width, height)
}

// 创建地图
const createMap = () => {
  if (!scene || !mapData.value || !outlineData.value) return

  const data = mapData.value as {
    features: Array<{
      properties: { name: string; centroid: [number, number]; center: [number, number] }
    }>
  }

  const projection = geoMercator().center(data.features[0].properties.centroid).translate([0, 0])

  // 创建地图组
  mapGroup = new THREE.Group()
  mapGroup.rotation.x = -Math.PI / 2
  mapGroup.scale.set(0.8, 0.8, 0.8)

  // 基础地图
  createBaseMap(mapGroup, projection)

  // 轮廓线
  createOutline(mapGroup, projection)

  // 飞线
  createFlyLines(mapGroup, projection)

  scene.add(mapGroup)

  // 相机动画
  gsap.fromTo(
    camera.position,
    { x: -5, y: 8, z: 15 },
    { x: 0, y: 10, z: 15, duration: 1.5, ease: 'sine.inOut' }
  )
}

// 创建基础地图
const createBaseMap = (group: THREE.Group, projection: ReturnType<typeof geoMercator>) => {
  const data = mapData.value as {
    features: Array<{
      properties: { name: string; centroid: [number, number]; center: [number, number] }
      geometry: { coordinates: number[][][][] }
    }>
  }

  const textureLoader = new THREE.TextureLoader()
  const texture = textureLoader.load('/sc-datav/assets/sc_map.png')
  const normalMap = textureLoader.load('/sc-datav/assets/sc_normal_map.png')
  displacementTexture = textureLoader.load('/sc-datav/assets/sc_displacement_map.png')

  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping
  if (displacementTexture) {
    displacementTexture.wrapS = displacementTexture.wrapT = THREE.RepeatWrapping
  }

  const bbox = new THREE.Box2()
  const regions: Array<{
    name: string
    center: THREE.Vector3
    shapes: THREE.Shape[]
    points: THREE.Vector2[][]
  }> = []

  const toV2 = (coord: number[]) => {
    const projected = projection(coord as [number, number])
    const v = new THREE.Vector2(projected?.[0] ?? 0, -(projected?.[1] ?? 0))
    bbox.expandByPoint(v)
    return v
  }

  data.features.forEach((feature) => {
    const centroid = feature.properties.centroid ?? feature.properties.center
    const projected = projection(centroid)
    const center = new THREE.Vector3(projected?.[0] ?? 0, -(projected?.[1] ?? 0), 0)

    const shapes: THREE.Shape[] = []
    const points: THREE.Vector2[][] = []

    feature.geometry.coordinates.forEach((polygon) => {
      polygon.forEach((ring) => {
        const ringPoints = ring.map(toV2)
        points.push(ringPoints)
        shapes.push(new THREE.Shape(ringPoints))
      })
    })

    regions.push({
      name: feature.properties.name,
      center,
      shapes,
      points,
    })
  })

  const width = bbox.max.x - bbox.min.x
  const height = bbox.max.y - bbox.min.y

  regionLinesGroup = new THREE.Group()
  regionLinesGroup.position.z = 0.01
  group.add(regionLinesGroup)

  regions.forEach((reg) => {
    const geometry = new THREE.ShapeGeometry(reg.shapes)
    const pos = geometry.attributes.position
    const uv: number[] = []
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      uv.push((x - bbox.min.x) / width, (y - bbox.min.y) / height)
    }
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))

    const material = new THREE.MeshStandardMaterial({
      map: texture,
      normalMap,
      metalness: 0.2,
      roughness: 0.5,
      side: THREE.DoubleSide,
    })
    baseMapMaterials.push(material)

    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.z = 0.51
    group.add(mesh)

    // 区域边界线（旧样式）
    if (!newStyle.value && reg.points[0]) {
      const linePoints = reg.points[0].map((p) => new THREE.Vector3(p.x, p.y, 0))
      const lineGeometry = new THREE.BufferGeometry().setFromPoints(linePoints)
      const lineMaterial = new THREE.LineBasicMaterial({ color: 0xa7a7a7, linewidth: 1 })
      const line = new THREE.Line(lineGeometry, lineMaterial)
      regionLinesGroup.add(line)
    }

    // 区域名称标签
    const labelDiv = document.createElement('div')
    labelDiv.className = 'region-label'
    labelDiv.textContent = reg.name
    const label = new CSS2DObject(labelDiv)
    label.position.set(reg.center.x, reg.center.y, newStyle.value ? 0.6 : 0.2)
    group.add(label)
    regionLabels.push(label)
  })
}

// 创建轮廓线（扫光效果）
const createOutline = (group: THREE.Group, projection: ReturnType<typeof geoMercator>) => {
  const data = outlineData.value as {
    features: Array<{ geometry: { coordinates: number[][][] } }>
  }

  const uniforms = {
    uRiseTime: { value: -0.8 },
    uRiseColor: { value: new THREE.Color('#90aba7') },
  }

  const material = new THREE.MeshPhysicalMaterial({
    transparent: true,
    opacity: 0.9,
    color: '#0e171a',
    side: THREE.DoubleSide,
  })

  material.onBeforeCompile = (shader) => {
    shader.uniforms = { ...shader.uniforms, ...uniforms }
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `
        #include <common>
        varying vec3 vTransformedNormal;
        varying float vHeight;
      `
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vTransformedNormal = normalize(normal);
        vHeight = transformed.z;
      `
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
        #include <common>
        uniform vec3 uRiseColor;
        uniform float uRiseTime;
        varying float vHeight;
        varying vec3 vTransformedNormal;

        vec3 riseLine() {
          float smoothness = 0.5;
          float speed = uRiseTime;
          bool isTopBottom = (vTransformedNormal.z > 0.0 || vTransformedNormal.z < 0.0) && vTransformedNormal.x == 0.0 && vTransformedNormal.y == 0.0;
          float ratio = isTopBottom ? 0.0 : smoothstep(speed, speed + smoothness, vHeight) - smoothstep(speed + smoothness, speed + smoothness * 2.0, vHeight);
          return uRiseColor * ratio;
        }
      `
      )
      .replace(
        '#include <dithering_fragment>',
        `
        #include <dithering_fragment>
        gl_FragColor = gl_FragColor + vec4(riseLine(), 1.0);
      `
      )
  }

  data.features.forEach((feature) => {
    feature.geometry.coordinates.forEach((polygon) => {
      polygon.forEach((ring) => {
        const shape = new THREE.Shape(
          ring.map((coord) => {
            const projected = projection(coord as [number, number])
            return new THREE.Vector2(projected?.[0] ?? 0, -(projected?.[1] ?? 0))
          })
        )

        const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false })
        const mesh = new THREE.Mesh(geometry, material)
        mesh.renderOrder = 1
        group.add(mesh)
      })
    })
  })

  group.userData.outlineUniforms = uniforms
}

// 创建飞线
const createFlyLines = (group: THREE.Group, projection: ReturnType<typeof geoMercator>) => {
  const data = outlineData.value as {
    features: Array<{ geometry: { coordinates: number[][][] } }>
  }

  const v3Arr: THREE.Vector3[] = []
  data.features.forEach((feature) => {
    const ring = feature.geometry.coordinates[0]?.[0]
    if (!ring) return
    ring.forEach((coord) => {
      const projected = projection(coord as [number, number])
      v3Arr.push(new THREE.Vector3(projected?.[0] ?? 0, -(projected?.[1] ?? 0), 0.49))
    })
  })

  if (v3Arr.length === 0) return

  const points = new THREE.CatmullRomCurve3(v3Arr).getSpacedPoints(800)
  const num = 50
  const startIndex = Math.floor((points.length - 35) * Math.random())
  const segmentPoints = points.slice(startIndex, startIndex + num)
  const curve = new THREE.CatmullRomCurve3(segmentPoints)
  const curvePoints = curve.getSpacedPoints(200)

  const geometry = new THREE.BufferGeometry().setFromPoints(curvePoints)
  const half = Math.floor(curvePoints.length / 2)
  const percentArr = curvePoints.map((_, i) => (i < half ? i / half : 1 - (i - half) / half))
  geometry.setAttribute('percent', new THREE.Float32BufferAttribute(percentArr, 1))

  const material = new THREE.PointsMaterial({
    transparent: true,
    color: '#ffffff',
    size: 0.2,
  })

  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'attribute float percent;\nvoid main() {')
      .replace('gl_PointSize = size;', 'gl_PointSize = percent * size;')
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <output_fragment>',
      `
        #include <output_fragment>
        float r = distance(gl_PointCoord, vec2(0.5));
        float alpha = pow(1.0 - r / 0.5, 6.0);
        gl_FragColor = vec4(gl_FragColor.rgb, gl_FragColor.a * alpha);
      `
    )
  }

  const flyLine = new THREE.Points(geometry, material)
  flyLine.position.z = 0.01
  group.add(flyLine)

  group.userData.flyLine = { points, geometry, num, index: { value: startIndex }, curve }
}

// 渲染循环
const clock = new THREE.Clock()

const animate = () => {
  animationId = requestAnimationFrame(animate)
  const delta = clock.getDelta()

  controls.update()

  // 轮廓线扫光动画
  if (mapGroup?.userData.outlineUniforms) {
    const uniforms = mapGroup.userData.outlineUniforms as { uRiseTime: { value: number } }
    uniforms.uRiseTime.value =
      uniforms.uRiseTime.value >= 0.5 ? -0.8 : uniforms.uRiseTime.value + 0.003
  }

  // 飞线动画
  if (mapGroup?.userData.flyLine) {
    const { points, geometry, num, index, curve } = mapGroup.userData.flyLine as {
      points: THREE.Vector3[]
      geometry: THREE.BufferGeometry
      num: number
      index: { value: number }
      curve: THREE.CatmullRomCurve3
    }
    index.value = (index.value + 60 * delta) % points.length
    const start = Math.floor(index.value)
    const end = start + num
    const segment: THREE.Vector3[] =
      end <= points.length
        ? points.slice(start, end)
        : points.slice(start).concat(points.slice(0, end - points.length))
    curve.points = segment
    geometry.setFromPoints(curve.getSpacedPoints(200))
  }

  renderer.render(scene, camera)
  labelRenderer.render(scene, camera)
}

// 清理
const cleanup = () => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
  window.removeEventListener('resize', handleResize)
  controls.dispose()
  renderer.dispose()
  scene.traverse((object) => {
    const mesh = object as THREE.Mesh
    if (mesh.geometry) {
      mesh.geometry.dispose()
    }
    if (mesh.material) {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      materials.forEach((mat) => {
        const texKeys = Object.keys(mat).filter(
          (k) => k.toLowerCase().includes('texture') || k.toLowerCase().includes('map')
        )
        texKeys.forEach((key) => {
          const tex = (mat as unknown as Record<string, unknown>)[key] as THREE.Texture | undefined
          if (tex && typeof tex.dispose === 'function') {
            tex.dispose()
          }
        })
        mat.dispose()
      })
    }
  })
}

// 初始化
onMounted(async () => {
  initScene()
  await loadMapData()
  createMap()
  animate()
})

onUnmounted(() => {
  cleanup()
})
</script>

<style>
.region-label {
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
  white-space: nowrap;
  pointer-events: none;
  user-select: none;
}
</style>
