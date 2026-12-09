<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 0.3, 7.4]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 25 }"
    :clear-color="0x02040a"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="RELIEF IMAGE"
        title="浮雕图 · 差分光照"
        note="对原图做四向亮度差分，把平面照片重新解释成受侧光照射的浮雕；强度滑杆直接改变凹凸感。"
        :stats="[
          { label: '源图', value: 'dlam.jpg' },
          { label: '差分', value: '4 Tap' },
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

  scene.background = new THREE.Color(0x02040a)
  controls.target.set(0, 0, 0)
  controls.enableDamping = true
  controls.update()

  addDustField(scene, { count: 420, radius: 12, color: 0x7dd3fc, size: 0.025, opacity: 0.22 })

  const texture = new THREE.TextureLoader().load(
    props.example?.globals?.FILE_HOST + 'threeExamples/shader/dlam.jpg'
  )
  texture.colorSpace = THREE.SRGBColorSpace

  const uniforms = {
    uTexture: { value: texture },
    uScale: { value: 2.2 },
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color(0x071a2e) },
    uColorB: { value: new THREE.Color(0x67e8f9) },
  }

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexture;
      uniform float uScale;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
      void main() {
        vec2 texel = vec2(1.0 / 1024.0, 1.0 / 768.0);
        float center = luma(texture2D(uTexture, vUv).rgb);
        float left = luma(texture2D(uTexture, vUv - vec2(texel.x, 0.0)).rgb);
        float right = luma(texture2D(uTexture, vUv + vec2(texel.x, 0.0)).rgb);
        float top = luma(texture2D(uTexture, vUv + vec2(0.0, texel.y)).rgb);
        float bottom = luma(texture2D(uTexture, vUv - vec2(0.0, texel.y)).rgb);
        float dx = right - left;
        float dy = top - bottom;
        float relief = length(vec2(dx, dy)) * uScale;
        float light = clamp(0.58 - dx * 1.8 - dy * 1.2, 0.0, 1.0);
        vec3 base = mix(uColorA, uColorB, clamp(center * 0.5 + light * 0.5, 0.0, 1.0));
        vec3 color = base * (0.55 + light * 0.7);
        color += uColorB * relief * 0.8;
        float scan = smoothstep(0.03, 0.0, abs(vUv.y - fract(uTime * 0.08))) * 0.18;
        color += uColorB * scan;
        float edge = smoothstep(0.0, 0.035, vUv.x) * smoothstep(1.0, 0.965, vUv.x)
                   * smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.95, vUv.y);
        gl_FragColor = vec4(color, edge);
      }
    `,
    transparent: true,
  })

  const relief = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.6), material)
  scene.add(relief)

  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(10.6, 7.2),
    new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          float glow = smoothstep(1.0, 0.1, length((vUv - 0.5) * vec2(1.0, 1.4)));
          gl_FragColor = vec4(0.015, 0.05, 0.09, glow * 0.45);
        }
      `,
      transparent: true,
      depthWrite: false,
    })
  )
  back.position.z = -0.35
  scene.add(back)

  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(7.7, 4.7)),
    new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.5 })
  )
  frame.position.z = 0.01
  scene.add(frame)

  const cornerMaterial = new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
  for (const x of [-4.05, 4.05]) {
    for (const y of [-2.55, 2.55]) {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.025), cornerMaterial)
      corner.position.set(x, y, 0.02)
      scene.add(corner)
      const vertical = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.32, 0.025), cornerMaterial)
      vertical.position.set(x, y, 0.02)
      scene.add(vertical)
    }
  }

  const params = { relief: 2.2, colorA: '#071a2e', colorB: '#67e8f9', float: 0.04 }
  gui = new GUI({ title: '浮雕强度' })
  gui.add(params, 'relief', 0, 6, 0.01).name('浮雕强度').onChange((value: number) => {
    uniforms.uScale.value = value
  })
  gui.addColor(params, 'colorA').name('暗部').onChange((value: string) => uniforms.uColorA.value.set(value))
  gui.addColor(params, 'colorB').name('亮部').onChange((value: string) => uniforms.uColorB.value.set(value))
  gui.add(params, 'float', 0, 0.2, 0.005).name('画面浮动')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    uniforms.uTime.value = time
    relief.position.y = Math.sin(time * 0.55) * params.float
    back.position.y = relief.position.y
    frame.position.y = relief.position.y
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>