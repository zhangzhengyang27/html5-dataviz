<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 0.8, 7.5]"
    :camera-look-at="[0, 0.3, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 30 }"
    :clear-color="0x050a14"
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="WAVE SHADER"
        title="图像波动 · 风中旗帜"
        note="顶点着色器按正弦波推动平面；纹理颜色和起伏亮度同时变化。"
        :stats="[
          { label: '细分', value: '128 × 64' },
          { label: '波动', value: 'GPU' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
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

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x050a14)
  scene.fog = new THREE.Fog(0x050a14, 8, 26)
  if (controls) {
    controls.target.set(0, 0.3, 0)
    controls.update()
  }

  addStudioFloor(scene, { y: -1.8, size: 22, color: 0x07101b, gridColor: 0x173e54 })

  const fallbackCanvas = document.createElement('canvas')
  fallbackCanvas.width = 512
  fallbackCanvas.height = 256
  const context = fallbackCanvas.getContext('2d')
  if (context) {
    const gradient = context.createLinearGradient(0, 0, 512, 0)
    gradient.addColorStop(0, '#0ea5e9')
    gradient.addColorStop(0.5, '#f472b6')
    gradient.addColorStop(1, '#fbbf24')
    context.fillStyle = gradient
    context.fillRect(0, 0, 512, 256)
    context.fillStyle = 'rgba(255,255,255,0.55)'
    context.fillRect(40, 80, 300, 4)
    context.fillRect(40, 108, 240, 3)
    context.fillRect(40, 136, 280, 3)
  }
  const fallbackTexture = new THREE.CanvasTexture(fallbackCanvas)
  fallbackTexture.colorSpace = THREE.SRGBColorSpace

  const textureLoader = new THREE.TextureLoader()
  const flagTexture = textureLoader.load(
    props.example?.globals?.FILE_HOST + 'threeExamples/shader/flag.webp',
    (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace
      shadeMaterial.uniforms.uTexture.value = texture
    },
    undefined,
    () => {
      // 资源缺失时使用本地渐变纹理兜底，示例仍能展示顶点波动。
    }
  )

  const shadeMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAmplitude: { value: 0.16 },
      uFrequency: { value: 8.0 },
      uTexture: { value: fallbackTexture },
    },
    vertexShader: `
      precision mediump float;
      uniform float uTime;
      uniform float uAmplitude;
      uniform float uFrequency;
      varying vec2 vUv;
      varying float vWave;

      void main() {
        vUv = uv;
        vec4 modelPosition = modelMatrix * vec4(position, 1.0);
        float wave = sin((modelPosition.x + uTime * 1.8) * uFrequency) * uAmplitude;
        wave += sin((modelPosition.y - uTime * 1.2) * uFrequency * 1.4) * uAmplitude * 0.35;
        modelPosition.z += wave;
        vWave = wave;
        gl_Position = projectionMatrix * viewMatrix * modelPosition;
      }
    `,
    fragmentShader: `
      precision mediump float;
      uniform sampler2D uTexture;
      varying vec2 vUv;
      varying float vWave;

      void main() {
        vec4 textureColor = texture2D(uTexture, vUv);
        float shade = 0.82 + vWave * 1.1;
        gl_FragColor = vec4(textureColor.rgb * shade, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  })

  // 旗帜纹理可能尚未加载完，先赋值兜底纹理，避免首帧黑面。
  shadeMaterial.uniforms.uTexture.value = fallbackTexture
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.4, 128, 64), shadeMaterial)
  plane.position.y = 0.6
  plane.rotation.y = -0.16
  scene.add(plane)

  const poleMaterial = new THREE.MeshStandardMaterial({
    color: 0x27364a,
    roughness: 0.45,
    metalness: 0.55,
  })
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 4.6, 16), poleMaterial)
  pole.position.set(-2.45, -0.2, 0)
  pole.castShadow = true
  scene.add(pole)

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.22, 32), poleMaterial)
  base.position.set(-2.45, -2.48, 0)
  base.receiveShadow = true
  scene.add(base)

  addDustField(scene, { count: 360, radius: 18, color: 0x5d88ff, size: 0.03, opacity: 0.35 })

  const params = {
    speed: 1.4,
    amplitude: 0.16,
    frequency: 8,
  }
  gui = new GUI({ title: '风场参数' })
  gui.add(params, 'speed', 0.2, 3, 0.05).name('风速')
  gui.add(params, 'amplitude', 0.02, 0.4, 0.01).name('振幅').onChange((value: number) => {
    shadeMaterial.uniforms.uAmplitude.value = value
  })
  gui.add(params, 'frequency', 2, 18, 0.5).name('频率').onChange((value: number) => {
    shadeMaterial.uniforms.uFrequency.value = value
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    shadeMaterial.uniforms.uTime.value = time
    plane.rotation.z = Math.sin(time * 0.4) * 0.02
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
