<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 5.5, 13]"
    :camera-look-at="[0, 0.6, 0]"
    :camera-options="{ fov: 45, near: 0.1, far: 60 }"
    :clear-color="0x03060d"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="WAVE PARTICLE"
        title="粒子波场 · 数字海面"
        note="18 万个点组成起伏的粒子海，波峰染成青色、波谷沉入深蓝；可实时调整波幅与频率。"
        :stats="[
          { label: '点阵', value: '180 × 180' },
          { label: '波形', value: 'Sine' },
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
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060d)
  scene.fog = new THREE.Fog(0x03060d, 14, 36)
  if (controls) {
    controls.target.set(0, 0.6, 0)
    controls.enableDamping = true
    controls.update()
  }

  const geometry = new THREE.PlaneGeometry(30, 30, 180, 180)
  const sizes = new Float32Array(geometry.attributes.position.count)
  for (let i = 0; i < sizes.length; i++) sizes[i] = 0.5 + Math.random() * 2.4
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uElevation: { value: 1.1 },
      uFrequency: { value: 0.8 },
      uSize: { value: 22 },
      uColor: { value: new THREE.Color(0x67e8f9) },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uElevation;
      uniform float uFrequency;
      uniform float uSize;
      attribute float aSize;
      varying float vHeight;
      varying float vAlpha;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        world.y = sin(world.x * uFrequency + uTime) * cos(world.z * uFrequency * 0.58 - uTime * 0.7) * uElevation;
        vec4 view = viewMatrix * world;
        gl_Position = projectionMatrix * view;
        gl_PointSize = uSize * aSize / max(0.6, -view.z);
        vHeight = world.y;
        vAlpha = smoothstep(22.0, 6.0, length(world.xz));
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uElevation;
      varying float vHeight;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float t = clamp(vHeight / max(uElevation, 0.001) * 0.5 + 0.5, 0.0, 1.0);
        vec3 color = mix(vec3(0.04, 0.16, 0.52), uColor, t);
        float alpha = (0.12 + t * 0.68) * smoothstep(1.0, 0.15, d) * vAlpha;
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

  const points = new THREE.Points(geometry, material)
  points.rotation.x = -Math.PI / 2
  scene.add(points)

  const horizon = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 8),
    new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          float glow = smoothstep(0.62, 0.0, abs(vUv.y - 0.1));
          gl_FragColor = vec4(0.02, 0.22, 0.45, glow * 0.24);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  )
  horizon.position.set(0, 0.1, -15)
  scene.add(horizon)

  const params = { amplitude: 1.1, frequency: 0.8, size: 22, speed: 1, running: true }
  gui = new GUI({ title: '粒子波' })
  gui.add(params, 'amplitude', 0.1, 2.4, 0.01).name('波幅').onChange((value: number) => {
    material.uniforms.uElevation.value = value
  })
  gui.add(params, 'frequency', 0.2, 2.2, 0.01).name('频率').onChange((value: number) => {
    material.uniforms.uFrequency.value = value
  })
  gui.add(params, 'size', 4, 60, 1).name('粒子大小').onChange((value: number) => {
    material.uniforms.uSize.value = value
  })
  gui.addColor({ color: '#67e8f9' }, 'color').name('波峰颜色').onChange((value: string) => {
    material.uniforms.uColor.value.set(value)
  })
  gui.add(params, 'speed', 0, 2.5, 0.05).name('流速')
  gui.add(params, 'running').name('播放')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    if (!params.running) return
    time += delta * params.speed
    material.uniforms.uTime.value = time
    horizon.position.z = -15 + Math.sin(time * 0.3) * 1.5
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
