<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 1.2, 7.6]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 40 }"
    :clear-color="0x03060f"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="DISSOLVE"
        title="溶解星球 · 噪声阈值"
        note="用噪声贴图与纵向高度共同决定溶解阈值，地球表面从下往上被噪声“吃掉”，再以纯色重新凝聚。"
        :stats="[
          { label: '噪声', value: 'tex2.png' },
          { label: '循环', value: 'Dissolve' },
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
import { addDustField } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

const props = defineProps({
  example: {
    type: Object,
    default: () => ({}),
  },
})

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060f)
  controls.target.set(0, 0, 0)
  controls.enableDamping = true
  controls.update()

  addDustField(scene, { count: 900, radius: 18, color: 0x93c5fd, size: 0.028, opacity: 0.38 })
  scene.add(new THREE.AmbientLight(0x334155, 1.2))

  const textures = new THREE.TextureLoader()
  const earth = textures.load(props.example?.globals?.FILE_HOST + 'threeExamples/shader/earth1.jpg')
  earth.colorSpace = THREE.SRGBColorSpace
  const noise = textures.load(props.example?.globals?.FILE_HOST + 'threeExamples/shader/tex2.png')

  const uniforms = {
    uTime: { value: 0 },
    uInvert: { value: 0 },
    uColor: { value: new THREE.Color(0x22d3ee) },
    uWidth: { value: 0.5 },
    uEarth: { value: earth },
    uNoise: { value: noise },
  }

  const dissolveMaterial = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uInvert;
      uniform float uWidth;
      uniform vec3 uColor;
      uniform sampler2D uEarth;
      uniform sampler2D uNoise;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        float height = clamp((vWorld.y + 2.3) / 4.6, 0.0, 1.0);
        float t = uInvert > 0.5 ? 1.0 - fract(uTime) : fract(uTime);
        float h = texture2D(uNoise, vUv).r;
        float threshold = t * (uWidth + 1.0);
        float mask = step(h + height * uWidth, threshold);
        float edge = smoothstep(0.06, 0.0, threshold - (h + height * uWidth));
        vec3 base = texture2D(uEarth, vUv).rgb;
        base *= 1.9;
        vec3 color = mix(base, uColor, mask * 0.42);
        color += uColor * edge * 1.2;
        float alpha = 1.0 - smoothstep(0.0, 0.02, threshold - (h + height * uWidth) - 0.16);
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
  })

  const globe = new THREE.Mesh(new THREE.SphereGeometry(2.3, 96, 64), dissolveMaterial)
  globe.rotation.y = -0.6
  scene.add(globe)

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(2.52, 64, 48),
    new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(0x38bdf8) } },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float rim = pow(1.0 - abs(dot(vNormal, vView)), 2.4);
          gl_FragColor = vec4(uColor, rim * 0.36);
        }
      `,
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  )
  scene.add(atmosphere)

  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.25, 0.035, 8, 160),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending })
  )
  orbitRing.rotation.x = Math.PI * 0.42
  orbitRing.rotation.z = -0.3
  scene.add(orbitRing)

  const params = { speed: 0.05, color: '#22d3ee', invert: false, spin: 0.08 }
  gui = new GUI({ title: '溶解星球' })
  gui.add(params, 'speed', 0, 0.3, 0.01).name('溶解速度')
  gui.addColor(params, 'color').name('溶解色').onChange((value: string) => uniforms.uColor.value.set(value))
  gui.add(params, 'invert').name('反向').onChange((value: boolean) => {
    uniforms.uInvert.value = value ? 1 : 0
  })
  gui.add(params, 'spin', 0, 0.4, 0.01).name('自转')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    uniforms.uTime.value = time
    globe.rotation.y += delta * params.spin
    orbitRing.rotation.z -= delta * 0.06
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
