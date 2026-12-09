<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 4.5, 15]"
    :camera-look-at="[0, 3.8, 0]"
    :camera-options="{ fov: 38, near: 0.1, far: 60 }"
    :clear-color="0x04060b"
    shadow-map
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="LAMPSHADE"
        title="灯罩 · 体积光"
        note="金属灯罩包裹暖光灯芯，向下投射柔和光锥；悬吊结构会缓慢摆动。"
        :stats="[
          { label: '灯罩', value: '64 段' },
          { label: '光源', value: 'Spot + Point' },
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

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x04060b)
  scene.fog = new THREE.Fog(0x04060b, 16, 42)
  if (controls) {
    controls.target.set(0, 3.8, 0)
    controls.enableDamping = true
    controls.update()
  }

  addStudioFloor(scene, { y: -2.6, size: 40, color: 0x0a0c12, gridColor: 0x2b2418 })
  addDustField(scene, { count: 260, radius: 18, color: 0xffc98a, size: 0.035, opacity: 0.3 })

  // 灯罩外壳需要外部光，否则只有内部点光时外壳会变成纯黑。
  scene.add(new THREE.AmbientLight(0x8fa4d6, 0.4))
  const rimLight = new THREE.DirectionalLight(0x9fc8ff, 2.2)
  rimLight.position.set(6, 10, 8)
  scene.add(rimLight)

  const lampGroup = new THREE.Group()
  scene.add(lampGroup)

  const shadeGeometry = new THREE.CylinderGeometry(3.2, 1.15, 2.4, 64, 1, true)
  const shade = new THREE.Mesh(
    shadeGeometry,
    new THREE.MeshStandardMaterial({
      color: 0x7d8fa8,
      metalness: 0.25,
      roughness: 0.55,
      emissive: 0x2b3f57,
      emissiveIntensity: 1.0,
      side: THREE.DoubleSide,
    })
  )
  shade.position.y = 4.2
  shade.castShadow = true
  lampGroup.add(shade)

  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(3.05, 1.0, 2.25, 64, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffcf9a,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  inner.position.y = 4.2
  lampGroup.add(inner)

  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(shadeGeometry, 18),
    new THREE.LineBasicMaterial({ color: 0xffc56b, transparent: true, opacity: 0.22 })
  )
  wire.position.copy(shade.position)
  lampGroup.add(wire)

  const rimMaterial = new THREE.MeshBasicMaterial({
    color: 0xffc56b,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const rimYs = [3.15, 3.6, 4.05, 4.5, 4.95, 5.4]
  rimYs.forEach((y, index) => {
    const t = (y - 3.0) / 2.4
    const radius = 1.15 + t * 2.05
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.025, 6, 80), rimMaterial)
    ring.rotation.x = Math.PI / 2
    ring.position.y = y
    ring.userData.baseOpacity = index % 2 === 0 ? 0.7 : 0.38
    lampGroup.add(ring)
  })

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xffe2b0 })
  )
  bulb.position.y = 3.5
  lampGroup.add(bulb)

  const pointLight = new THREE.PointLight(0xffc98a, 18, 16, 1.8)
  pointLight.position.set(0, 3.5, 0)
  lampGroup.add(pointLight)

  const spotLight = new THREE.SpotLight(0xffc98a, 38, 18, Math.PI / 5.4, 0.5, 1.4)
  spotLight.position.set(0, 3.4, 0)
  spotLight.target.position.set(0, -2.6, 0)
  spotLight.castShadow = true
  spotLight.shadow.mapSize.set(1024, 1024)
  lampGroup.add(spotLight)
  lampGroup.add(spotLight.target)

  const cable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 3.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.5, metalness: 0.5 })
  )
  cable.position.y = 7.2
  lampGroup.add(cable)

  const beamMaterial = new THREE.ShaderMaterial({
    uniforms: { uIntensity: { value: 1 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        float fade = smoothstep(0.0, 0.55, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
        gl_FragColor = vec4(1.0, 0.72, 0.42, edge * fade * 0.055 * uIntensity);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 4.6, 7.2, 48, 1, true), beamMaterial)
  beam.position.y = 0.35
  lampGroup.add(beam)

  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(6.8, 64),
    new THREE.ShaderMaterial({
      uniforms: { uIntensity: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `
        uniform float uIntensity;
        varying vec2 vUv;
        void main() {
          float dist = length(vUv - 0.5) * 2.0;
          float glow = pow(max(0.0, 1.0 - dist), 2.4);
          gl_FragColor = vec4(1.0, 0.72, 0.42, glow * 0.24 * uIntensity);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  )
  pool.rotation.x = -Math.PI / 2
  pool.position.y = -2.55
  scene.add(pool)

  const params = { swing: 0.6, intensity: 1, spin: 0.15, showBeam: true }
  gui = new GUI({ title: '吊灯' })
  gui.add(params, 'swing', 0, 1.4, 0.01).name('摆动幅度')
  gui.add(params, 'intensity', 0.2, 2, 0.01).name('光强').onChange((value: number) => {
    spotLight.intensity = 38 * value
    pointLight.intensity = 18 * value
    beamMaterial.uniforms.uIntensity.value = value
    ;(pool.material as THREE.ShaderMaterial).uniforms.uIntensity.value = value
  })
  gui.add(params, 'spin', 0, 0.4, 0.01).name('旋转速度')
  gui.add(params, 'showBeam').name('体积光锥').onChange((value: boolean) => {
    beam.visible = value
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    lampGroup.rotation.z = Math.sin(time * 0.42) * params.swing * 0.055
    lampGroup.rotation.x = Math.sin(time * 0.31) * params.swing * 0.03
    bulb.scale.setScalar(1 + Math.sin(time * 2.4) * 0.04)
    lampGroup.rotation.y += delta * params.spin
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
