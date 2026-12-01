<!--
  sc-datav Demo3 - 3D模型展示（风力涡轮机）
  功能：展示3D风力涡轮机模型，包含环境光照、网格地面、叶片旋转、交互高亮、Bloom后处理、拆解控制
  特点：
    - 使用 Three.js 加载 GLB 模型
    - HDR 环境光照
    - 网格地面
    - 叶片旋转动画
    - 鼠标悬停高亮
    - Bloom 后处理
    - 拆解/还原控制面板
    - FPS 显示
-->
<template>
  <div class="relative w-full h-screen bg-[#26282a] overflow-hidden">
    <!-- Three.js 场景容器 -->
    <div ref="containerRef" class="absolute inset-0 w-full h-full"></div>

    <!-- 加载提示：35MB 模型必须让用户看到进度，否则只能盯着黑屏猜 -->
    <div
      v-if="loading"
      class="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-sm z-10"
    >
      <div
        v-if="loadError"
        class="w-[320px] rounded-xl border border-red-300/30 bg-black/60 p-6 text-center"
      >
        <p class="text-white text-lg">3D 模型加载失败</p>
        <p class="mt-2 text-xs leading-5 text-white/60">{{ loadError }}</p>
        <button
          class="mt-4 rounded-full border border-white/25 px-4 py-1.5 text-xs text-white/80 hover:bg-white/10"
          type="button"
          @click="retryLoad"
        >
          重试加载
        </button>
      </div>
      <div v-else class="w-[320px] rounded-xl border border-white/15 bg-black/45 p-6">
        <p class="text-center text-lg text-white">正在加载 3D 模型</p>
        <p class="mt-1 text-center text-xs text-white/50">
          {{ modelProgress }}% · {{ formatBytes(modelLoadedBytes) }} / 1.3MB
        </p>
        <div class="mt-4 h-1 overflow-hidden rounded-full bg-white/15">
          <div
            class="h-full rounded-full bg-gradient-to-r from-[#00d4ff] to-[#257dff] transition-[width] duration-200"
            :style="{ width: `${modelProgress}%` }"
          />
        </div>
        <p class="mt-3 text-center text-[11px] leading-5 text-white/35">
          模型较大，首次加载会慢一些；完成后会自动进入场景
        </p>
      </div>
    </div>

    <!-- 信息面板 -->
    <div
      class="absolute top-5 left-5 bg-black/40 backdrop-blur-md border border-white/20 rounded p-4 text-white"
    >
      <h2 class="text-2xl font-bold mb-2">风力涡轮机模型</h2>
      <p class="text-sm text-white/70">3D 模型展示 - 支持鼠标交互</p>
      <div class="mt-4 space-y-1 text-sm">
        <p>左键拖拽：旋转视角</p>
        <p>滚轮：缩放</p>
        <p>右键：平移</p>
        <p>悬停模型：高亮显示</p>
      </div>
    </div>

    <!-- 控制面板 -->
    <div
      class="absolute bottom-5 right-5 bg-black/40 backdrop-blur-md border border-white/20 rounded p-4 text-white z-20"
    >
      <button
        class="px-4 py-2 bg-white/20 hover:bg-white/30 border border-white/30 rounded transition-colors text-sm"
        @click="toggleDisassembly"
      >
        {{ isDisassembled ? '还原' : '拆解' }}
      </button>
    </div>

    <!-- FPS 显示 -->
    <div
      class="absolute top-5 right-5 bg-black/40 backdrop-blur-md border border-white/20 rounded px-3 py-1 text-white text-xs font-mono z-20"
    >
      FPS: {{ fps }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, shallowRef, onUnmounted } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { gsap } from 'gsap'

// 状态
const loading = ref(true)
const isDisassembled = ref(false)
const fps = ref(0)
const modelProgress = ref(0)
const modelLoadedBytes = ref(0)
const loadError = ref('')

const MODEL_URL = '/sc-datav/model/turbine.glb'
// 仅用于服务端未返回 Content-Length 时估算进度，和文件实际体积保持一致。
const MODEL_BYTES = 1_300_000

const formatBytes = (bytes: number) => {
  if (!bytes) return '0MB'
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`
}

// Three.js 场景
const containerRef = shallowRef<HTMLDivElement | null>(null)
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let controls: OrbitControls
let composer: EffectComposer
let animationId = 0
let model: THREE.Group | null = null
let blade: THREE.Object3D | null = null

// Raycaster 交互
const raycaster = new THREE.Raycaster()
const mouse = new THREE.Vector2()
let hoveredMesh: THREE.Mesh | null = null
const originHexMap = new WeakMap<THREE.Mesh, number>()

// FPS 计算
let frameCount = 0
let lastFpsTime = 0

// 时钟
const clock = new THREE.Clock()

// 初始化场景
const initScene = () => {
  if (!containerRef.value) return

  const width = containerRef.value.clientWidth
  const height = containerRef.value.clientHeight

  // 场景
  scene = new THREE.Scene()

  // 相机
  camera = new THREE.PerspectiveCamera(25, width / height, 0.1, 100)
  camera.position.set(-10, 5, 12)
  camera.lookAt(0, 0, 0)

  // 渲染器
  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  containerRef.value.appendChild(renderer.domElement)

  // 控制器
  controls = new OrbitControls(camera, renderer.domElement)
  controls.autoRotate = true
  controls.autoRotateSpeed = 0.05
  controls.enableZoom = false
  controls.enableDamping = true
  controls.dampingFactor = 0.05
  controls.minPolarAngle = Math.PI / 2
  controls.maxPolarAngle = Math.PI / 2

  // 后处理
  composer = new EffectComposer(renderer)
  const renderPass = new RenderPass(scene, camera)
  composer.addPass(renderPass)

  const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 1.5, 0.4, 0.85)
  composer.addPass(bloomPass)

  const outputPass = new OutputPass()
  composer.addPass(outputPass)

  // 灯光
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5)
  scene.add(ambientLight)

  const directionalLight = new THREE.DirectionalLight(0xffffff, 1)
  directionalLight.position.set(5, 10, 5)
  directionalLight.castShadow = true
  directionalLight.shadow.mapSize.width = 2048
  directionalLight.shadow.mapSize.height = 2048
  directionalLight.shadow.bias = -0.001
  scene.add(directionalLight)

  // 网格地面
  const gridHelper = new THREE.GridHelper(30, 50, 0x8080ff, 0x808080)
  gridHelper.position.y = -1.4
  scene.add(gridHelper)

  // 鼠标交互事件
  renderer.domElement.addEventListener('mousemove', onMouseMove)

  // 窗口调整
  window.addEventListener('resize', handleResize)
}

// 鼠标移动 - 交互高亮
const onMouseMove = (event: MouseEvent) => {
  if (!containerRef.value || !model) return

  const rect = containerRef.value.getBoundingClientRect()
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(mouse, camera)
  const intersects = raycaster.intersectObject(model, true)

  // 还原之前悬停的 mesh
  if (hoveredMesh) {
    const originHex = originHexMap.get(hoveredMesh)
    if (originHex !== undefined) {
      const mat = hoveredMesh.material as THREE.MeshStandardMaterial
      mat.emissive.setHex(originHex)
    }
    hoveredMesh = null
  }

  if (intersects.length > 0) {
    const hit = intersects[0].object as THREE.Mesh
    if (hit.isMesh && hit.material instanceof THREE.MeshStandardMaterial) {
      hoveredMesh = hit
      if (!originHexMap.has(hit)) {
        originHexMap.set(hit, hit.material.emissive.getHex())
      }
      hit.material.emissive.setHex(0xff0000)
    }
  }
}

// 处理窗口调整
const handleResize = () => {
  if (!containerRef.value || !camera || !renderer) return

  const width = containerRef.value.clientWidth
  const height = containerRef.value.clientHeight

  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
  composer.setSize(width, height)
}

// 加载 HDR 环境
const loadEnvironment = async () => {
  try {
    const rgbeLoader = new RGBELoader()
    const hdrTexture = await rgbeLoader.loadAsync('/sc-datav/hdr/venice_sunset_1k.hdr')

    hdrTexture.mapping = THREE.EquirectangularReflectionMapping
    scene.environment = hdrTexture
    scene.background = hdrTexture
  } catch (error) {
    console.warn('HDR 环境加载失败，使用默认光照:', error)
  }
}

// 加载模型
// 不用 loadAsync 的原因：它拿不到下载进度，35MB 文件在弱网下会像卡死。
const loadModel = () =>
  new Promise<void>((resolve) => {
    const gltfLoader = new GLTFLoader()
    const dracoLoader = new DRACOLoader()
    // 使用项目内解码器，避免 gstatic 外链在离线/内网环境失败。
    dracoLoader.setDecoderPath('/vendor-draco/')
    gltfLoader.setDRACOLoader(dracoLoader)

    gltfLoader.load(
      MODEL_URL,
      (gltf) => {
        model = gltf.scene
        model.traverse((child) => {
          const mesh = child as THREE.Mesh
          if (mesh.isMesh) {
            mesh.castShadow = true
            mesh.receiveShadow = true
          }
        })

        // 调整模型位置和大小（与源项目一致：scale=2, position-z=-1）
        model.position.set(0, 0, -1)
        model.scale.set(2, 2, 2)

        // 查找叶片对象（未找到时静默处理，不影响后续渲染）
        blade = model.getObjectByName('defaultMaterial_45') ?? null

        scene.add(model)
        modelProgress.value = 100
        loading.value = false
        resolve()
      },
      (event) => {
        if (!event.lengthComputable && !event.total) {
          // 本地 dev server 有时不带 Content-Length；按已知文件体积估算，最多到 99%。
          modelLoadedBytes.value = event.loaded
          modelProgress.value = Math.min(99, Math.round((event.loaded / MODEL_BYTES) * 100))
          return
        }
        modelLoadedBytes.value = event.loaded
        modelProgress.value = Math.min(99, Math.round((event.loaded / event.total) * 100))
      },
      (error) => {
        console.warn('3D 模型加载失败:', error)
        loadError.value = '请检查网络后重试；如果反复失败，可能是模型资源未正确发布。'
        resolve()
      }
    )
  })

const retryLoad = async () => {
  loadError.value = ''
  modelProgress.value = 0
  modelLoadedBytes.value = 0
  loading.value = true
  await loadModel()
}

// 拆解/还原切换
const toggleDisassembly = () => {
  if (!model) return

  const v = !isDisassembled.value
  isDisassembled.value = v

  const children = model.children
  const length = children.length
  const mid = (length - 1) / 2
  const step = 0.1

  model.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (v) {
        child.userData.originPosition = child.position.clone()
      }
      const index = children.indexOf(child)
      const distance = (index - mid) * step

      gsap.to(child.position, {
        x: child.position.x,
        y: child.position.y,
        z: v ? distance : child.userData.originPosition?.z,
        duration: 1,
        ease: 'power2.inOut',
      })
    }
  })
}

// 渲染循环
const animate = () => {
  animationId = requestAnimationFrame(animate)

  const delta = clock.getDelta()

  // 叶片旋转（拆解状态下停止）
  if (blade && !isDisassembled.value) {
    blade.rotateY(delta * 10)
  }

  controls.update()
  composer.render()

  // FPS 计算
  frameCount++
  const now = performance.now()
  if (now - lastFpsTime >= 1000) {
    fps.value = frameCount
    frameCount = 0
    lastFpsTime = now
  }
}

// 清理
const cleanup = () => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
  window.removeEventListener('resize', handleResize)
  if (renderer) {
    renderer.domElement.removeEventListener('mousemove', onMouseMove)
  }
  controls.dispose()
  composer.dispose()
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
          if (tex) tex.dispose()
        })
        mat.dispose()
      })
    }
  })
}

// 初始化
onMounted(async () => {
  initScene()
  await Promise.all([loadEnvironment(), loadModel()])
  lastFpsTime = performance.now()
  animate()
})

onUnmounted(() => {
  cleanup()
})
</script>
