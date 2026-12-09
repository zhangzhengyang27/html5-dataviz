<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 3.2, 8.5]"
    :camera-look-at="[0, 0.9, 0]"
    :camera-options="{ fov: 38, near: 0.1, far: 80 }"
    :clear-color="0x04060b"
    shadow-map
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="MODEL BASE"
        title="模型展台 · 汽车转台"
        note="载入 car.glb 后按包围盒归一化，放到金属转台上；三点布光勾勒车身曲面。"
        :stats="[
          { label: '模型', value: 'car.glb' },
          { label: '灯光', value: 3 },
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
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

const props = defineProps({
  example: {
    type: Object,
    default: () => ({}),
  },
})

let gui: GUI | null = null

/** 模型缺失时的低模车体，保证示例不会只剩空转台。 */
function buildFallbackCar() {
  const group = new THREE.Group()
  const paint = new THREE.MeshStandardMaterial({ color: 0xb3202f, metalness: 0.65, roughness: 0.28 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x151820, metalness: 0.5, roughness: 0.5 })
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.75, 2), paint)
  body.position.y = 0.65
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 1.7), paint)
  cabin.position.set(-0.2, 1.25, 0)
  group.add(body, cabin)
  for (const x of [-1.35, 1.35]) {
    for (const z of [-0.95, 0.95]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.34, 20), dark)
      wheel.rotation.x = Math.PI / 2
      wheel.position.set(x, 0.42, z)
      group.add(wheel)
    }
  }
  return group
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const renderer = ctx.renderer as THREE.WebGLRenderer
  const controls = ctx.controls

  scene.background = new THREE.Color(0x04060b)
  scene.fog = new THREE.Fog(0x04060b, 18, 44)
  if (controls) {
    controls.target.set(0, 0.9, 0)
    controls.enableDamping = true
    controls.minDistance = 5
    controls.maxDistance = 16
    controls.maxPolarAngle = Math.PI / 2.05
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x8fa4d6, 0.35))
  const keyLight = new THREE.DirectionalLight(0xfff2dc, 3.6)
  keyLight.position.set(5, 8, 6)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  scene.add(keyLight)
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.4)
  rimLight.position.set(-8, 4, -6)
  scene.add(rimLight)
  const fillLight = new THREE.DirectionalLight(0xa855f7, 1.2)
  fillLight.position.set(7, 2, -4)
  scene.add(fillLight)

  // 室内环境贴图让车漆与玻璃有可参考的反射，而不是只吃直射光。
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.85
  pmrem.dispose()

  const { floor } = addStudioFloor(scene, { y: 0, size: 40, color: 0x080b12, gridColor: 0x1b2f3a })
  const floorMaterial = floor.material as THREE.MeshStandardMaterial
  floorMaterial.roughness = 0.3
  floorMaterial.metalness = 0.42

  addDustField(scene, { count: 180, radius: 16, color: 0x7dd3fc, size: 0.028, opacity: 0.24 })

  const turntable = new THREE.Group()
  scene.add(turntable)

  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(3.1, 3.25, 0.16, 64),
    new THREE.MeshStandardMaterial({ color: 0x0c121b, metalness: 0.7, roughness: 0.26 })
  )
  platform.position.y = 0.08
  platform.receiveShadow = true
  turntable.add(platform)

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.12, 0.035, 6, 120),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  ring.rotation.x = Math.PI / 2
  ring.position.y = 0.18
  turntable.add(ring)

  const glowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 64),
    new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float glow = pow(max(0.0, 1.0 - d), 2.2);
          gl_FragColor = vec4(0.1, 0.55, 0.9, glow * 0.16);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  )
  glowDisc.rotation.x = -Math.PI / 2
  glowDisc.position.y = 0.17
  turntable.add(glowDisc)

  let carGroup: THREE.Group | null = null

  const finishCar = (model: THREE.Object3D) => {
    const box = new THREE.Box3().setFromObject(model)
    const size = box.getSize(new THREE.Vector3())
    const maxSide = Math.max(size.x, size.z) || 1
    model.scale.setScalar(4.9 / maxSide)
    const scaledBox = new THREE.Box3().setFromObject(model)
    const center = scaledBox.getCenter(new THREE.Vector3())
    model.position.x -= center.x
    model.position.z -= center.z
    model.position.y -= scaledBox.min.y
    model.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true
        child.receiveShadow = true
      }
    })
    carGroup = new THREE.Group()
    carGroup.add(model)
    turntable.add(carGroup)
  }

  const loader = new GLTFLoader()
  loader.setDRACOLoader(new DRACOLoader().setDecoderPath(props.example?.globals?.FILE_HOST + 'js/three/draco/'))
  loader.load(
    props.example?.globals?.HOST + '/files/model/car.glb',
    (gltf: any) => finishCar(gltf.scene),
    undefined,
    () => finishCar(buildFallbackCar())
  )

  const params = { spin: 0.2, key: 1, showDisc: true }
  gui = new GUI({ title: '模型展台' })
  gui.add(params, 'spin', 0, 0.8, 0.01).name('转台速度')
  gui.add(params, 'key', 0.2, 2, 0.01).name('主光强度').onChange((value: number) => {
    keyLight.intensity = 3.6 * value
    rimLight.intensity = 2.4 * value
  })
  gui.add(params, 'showDisc').name('底部光晕').onChange((value: boolean) => {
    glowDisc.visible = value
  })

  ctx.addUpdateCallback((delta: number) => {
    turntable.rotation.y += delta * params.spin
    ring.rotation.z += delta * params.spin * 1.4
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
