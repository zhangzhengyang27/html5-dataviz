<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[6.4, 3.4, 9]"
    :camera-look-at="[0, 0.7, 0]"
    :camera-options="{ fov: 38, near: 0.1, far: 40 }"
    :clear-color="0x05080f"
    shadow-map
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="CLIPPING PLANE"
        title="裁剪动画 · 汽车剖面"
        note="裁剪平面沿车身穿行，配合发光扫描面观察模型内部；平面位置自动往返。"
        :stats="[
          { label: '模型', value: 'GLB' },
          { label: '裁剪', value: 'Plane' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { GUI } from 'lil-gui'
import gsap from 'gsap'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'

const props = defineProps({
  example: {
    type: Object,
    default: () => ({}),
  },
})

let gui: GUI | null = null
let timeline: any = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const camera = ctx.camera as THREE.PerspectiveCamera
  const renderer = ctx.renderer as THREE.WebGLRenderer
  const controls = ctx.controls

  scene.background = new THREE.Color(0x05080f)
  scene.fog = new THREE.Fog(0x05080f, 14, 34)
  renderer.localClippingEnabled = true
  if (controls) {
    controls.target.set(0, 0.7, 0)
    controls.enableDamping = true
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x8fa4d6, 0.35))
  const keyLight = new THREE.DirectionalLight(0xffffff, 3.0)
  keyLight.position.set(6, 9, 5)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  keyLight.shadow.camera.left = -8
  keyLight.shadow.camera.right = 8
  keyLight.shadow.camera.top = 8
  keyLight.shadow.camera.bottom = -8
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 26
  scene.add(keyLight)
  const fillLight = new THREE.PointLight(0x7dd3fc, 7, 16, 2)
  fillLight.position.set(-5, 4, 6)
  scene.add(fillLight)

  addStudioFloor(scene, { y: -0.02, size: 24, color: 0x07101a, gridColor: 0x173e54 })
  addDustField(scene, { count: 260, radius: 15, color: 0x4f83ff, size: 0.03, opacity: 0.34 })

  const carGroup = new THREE.Group()
  scene.add(carGroup)

  // 模型未加载前先放一个简化车体，避免首屏白屏；加载完成后整体替换。
  const proxy = new THREE.Group()
  const proxyMaterial = new THREE.MeshStandardMaterial({
    color: 0x1f3346,
    roughness: 0.35,
    metalness: 0.55,
  })
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.9, 1.8), proxyMaterial)
  body.position.y = 0.9
  body.castShadow = true
  proxy.add(body)
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 1.55), proxyMaterial)
  cabin.position.set(0.1, 1.65, 0)
  cabin.castShadow = true
  proxy.add(cabin)
  carGroup.add(proxy)

  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
  const scanMaterial = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const scanMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.2), scanMaterial)
  scanMesh.position.set(0, 1.2, 0)
  scene.add(scanMesh)
  const scanEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(5.4, 3.2)),
    new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.55 })
  )
  scanMesh.add(scanEdges)

  const scanRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.8, 0.035, 8, 120),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  scanRing.rotation.x = Math.PI / 2
  scanRing.position.y = 0.06
  scene.add(scanRing)

  let clipMin = -2.2
  let clipMax = 2.2
  const syncScan = () => {
    scanMesh.position.z = clipPlane.constant
    scanEdges.position.z = 0
  }

  const startScan = () => {
    timeline?.kill()
    // 从完整车体开始向内裁切，让首屏先看到完整模型，再进入剖面动画。
    clipPlane.constant = clipMax
    syncScan()
    timeline = gsap.timeline({
      repeat: -1,
      yoyo: true,
      defaults: { duration: 3.4, ease: 'sine.inOut' },
      onUpdate: syncScan,
    })
    timeline.to(clipPlane, { constant: clipMin })
  }

  const loader = new GLTFLoader()
  const draco = new DRACOLoader()
  draco.setDecoderPath('/vendor-draco/')
  loader.setDRACOLoader(draco)
  const fileHost = props.example?.globals?.HOST || '/external-examples/3d-file-server'

  loader.load(
    fileHost + '/files/model/car.glb',
    (gltf) => {
      carGroup.clear()
      const model = gltf.scene
      model.traverse((object: any) => {
        if (!object.isMesh) return
        object.castShadow = true
        object.receiveShadow = true
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.forEach((material: THREE.Material) => {
          material.clippingPlanes = [clipPlane]
          material.clipShadows = true
          material.needsUpdate = true
        })
      })
      carGroup.add(model)

      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const scale = 4.6 / Math.max(size.x, size.y, size.z)
      model.scale.setScalar(scale)
      const scaledBox = new THREE.Box3().setFromObject(model)
      model.position.x -= (scaledBox.min.x + scaledBox.max.x) / 2
      model.position.z -= (scaledBox.min.z + scaledBox.max.z) / 2
      model.position.y -= scaledBox.min.y
      carGroup.rotation.y = 0.68

      const finalBox = new THREE.Box3().setFromObject(carGroup)
      clipMin = finalBox.min.z - 0.15
      clipMax = finalBox.max.z + 0.15
      startScan()
    },
    undefined,
    () => {
      // 模型失败时保留代理车体，裁剪面仍可演示。
      startScan()
    }
  )

  startScan()

  const params = {
    auto: true,
    speed: 1,
    play: () => startScan(),
  }
  gui = new GUI({ title: '裁剪控制' })
  gui.add(params, 'auto').name('自动往返').onChange((value: boolean) => {
    if (value) {
      timeline?.play()
    } else {
      timeline?.pause()
    }
  })
  gui.add(params, 'speed', 0.3, 2.5, 0.05).name('扫描速度').onChange((value: number) => {
    timeline?.timeScale(value)
  })
  gui.add(params, 'play').name('重新开始')

  ctx.addUpdateCallback((delta: number) => {
    scanRing.rotation.z += delta * 0.14
    scanMaterial.opacity = 0.08 + Math.abs(Math.sin(scanRing.rotation.z)) * 0.06
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
  timeline?.kill()
  timeline = null
})
</script>
