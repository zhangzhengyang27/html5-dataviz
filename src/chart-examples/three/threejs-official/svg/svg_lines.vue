<template>
  <SVGExampleScene
    camera="perspective"
    :camera-position="[0, 0, 9.5]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 33, near: 0.1, far: 100 }"
    @ready="onReady"
  >
    <template #default>
      <div class="svg-hud">
        <div class="svg-kicker">THREE.JS · SVGRENDERER</div>
        <div class="svg-title">线 · 轨道</div>
        <div class="svg-legend">
          <span><i class="swatch ring" />轨道环</span>
          <span><i class="swatch spiral" />螺旋</span>
          <span><i class="swatch wave" />波形</span>
          <span><i class="swatch star" />星形</span>
        </div>
        <div class="svg-note">线宽在多数浏览器被忽略，虚线用 dash / gap 区分</div>
      </div>
    </template>
  </SVGExampleScene>
</template>

<script setup lang="ts">
import SVGExampleScene from '@three-examples/SVGExampleScene.vue'
import * as THREE from 'three'

function circlePoints(radius: number, segments: number): THREE.Vector3[] {
  const points: THREE.Vector3[] = []
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2
    points.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0))
  }
  return points
}

function onReady(__stage: any) {
  const scene = __stage.scene as THREE.Scene
  const controls = __stage.controls

  THREE.ColorManagement.enabled = false
  scene.background = new THREE.Color(0x000000)
  if (controls) {
    controls.target.set(0, 0, 0)
    controls.update()
  }

  const palette = {
    cyan: 0x22d3ee,
    pink: 0xf472b6,
    amber: 0xfbbf24,
    violet: 0xa78bfa,
    green: 0x34d399,
    blue: 0x60a5fa,
    grid: 0x334155,
  }

  // 放射状短线提供坐标系参照，不让整个画面只剩几个孤立圆环。
  const spokePositions: number[] = []
  const spokeCount = 20
  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI * 2
    const inner = i % 3 === 0 ? 0.55 : 0.9
    const outer = 3.15
    spokePositions.push(
      Math.cos(angle) * inner, Math.sin(angle) * inner, 0,
      Math.cos(angle) * outer, Math.sin(angle) * outer, 0
    )
  }
  const spokesGeometry = new THREE.BufferGeometry()
  spokesGeometry.setAttribute('position', new THREE.Float32BufferAttribute(spokePositions, 3))
  scene.add(
    new THREE.LineSegments(
      spokesGeometry,
      new THREE.LineBasicMaterial({ color: palette.grid, transparent: true, opacity: 0.32 })
    )
  )

  const rings = new THREE.Group()
  const ringColors = [palette.cyan, palette.pink, palette.amber, palette.violet, palette.green]
  const ringGeometry = new THREE.BufferGeometry().setFromPoints(circlePoints(1, 180))

  for (let i = 0; i < 5; i++) {
    const dashed = i >= 3
    const material = dashed
      ? new THREE.LineDashedMaterial({
          color: ringColors[i],
          dashSize: 0.16 + i * 0.03,
          gapSize: 0.08 + i * 0.02,
          transparent: true,
          opacity: 0.72,
        })
      : new THREE.LineBasicMaterial({
          color: ringColors[i],
          transparent: true,
          opacity: 0.82,
        })

    const ring = new THREE.Line(ringGeometry, material)
    ring.scale.set(1.35 + i * 0.36, 0.68 + i * 0.15, 1)
    ring.rotation.x = 0.32 + i * 0.04
    ring.rotation.y = -0.18 + i * 0.06
    ring.rotation.z = i * 0.34
    if (dashed) ring.computeLineDistances()
    rings.add(ring)
  }
  scene.add(rings)

  const spiralPoints: THREE.Vector3[] = []
  const spiralSegments = 520
  for (let i = 0; i <= spiralSegments; i++) {
    const t = i / spiralSegments
    const angle = t * Math.PI * 2 * 7
    const radius = 0.3 + t * 2.35
    spiralPoints.push(
      new THREE.Vector3(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius * 0.72,
        Math.sin(angle * 0.5) * 0.12
      )
    )
  }
  const spiral = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(spiralPoints),
    new THREE.LineBasicMaterial({ color: palette.blue, transparent: true, opacity: 0.7 })
  )
  scene.add(spiral)

  const wavePoints: THREE.Vector3[] = []
  for (let i = 0; i <= 240; i++) {
    const x = -3.2 + (i / 240) * 6.4
    const y = -2.25 + Math.sin(x * 2.1) * 0.18 + Math.sin(x * 4.6) * 0.08
    wavePoints.push(new THREE.Vector3(x, y, 0.2))
  }
  const wave = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(wavePoints),
    new THREE.LineBasicMaterial({ color: palette.green, transparent: true, opacity: 0.8 })
  )
  scene.add(wave)

  const starPoints: THREE.Vector3[] = []
  const starTips = 5
  for (let i = 0; i < starTips * 2; i++) {
    const angle = (i / (starTips * 2)) * Math.PI * 2 - Math.PI / 2
    const radius = i % 2 === 0 ? 2.35 : 0.92
    starPoints.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0))
  }
  starPoints.push(starPoints[0].clone())
  const star = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(starPoints),
    new THREE.LineDashedMaterial({
      color: palette.amber,
      dashSize: 0.22,
      gapSize: 0.18,
      transparent: true,
      opacity: 0.62,
    })
  )
  star.computeLineDistances()
  scene.add(star)

  const core = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(circlePoints(0.42, 64)),
    new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.6 })
  )
  scene.add(core)

  __stage.addUpdateCallback((delta: number, elapsed: number) => {
    rings.rotation.z += delta * 0.08
    rings.children.forEach((ring, index) => {
      const line = ring as THREE.Line
      line.rotation.x = 0.32 + index * 0.04 + Math.sin(elapsed * 0.24 + index) * 0.12
      line.rotation.y = -0.18 + index * 0.06 + Math.cos(elapsed * 0.2 + index) * 0.1
    })
    spiral.rotation.z += delta * 0.16
    star.rotation.z -= delta * 0.12
    wave.position.x = Math.sin(elapsed * 0.3) * 0.18
  })
}
</script>

<style scoped>
.svg-hud {
  position: absolute;
  top: 64px;
  left: 12px;
  z-index: 4;
  width: 204px;
  padding: 10px 12px 11px;
  color: #dbeafe;
  background: rgba(8, 15, 28, 0.72);
  border: 1px solid rgba(96, 165, 250, 0.24);
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(14px);
  pointer-events: none;
  font-family: 'SFMono-Regular', Menlo, Consolas, monospace;
}

.svg-kicker {
  color: #7dd3fc;
  font-size: 9px;
  letter-spacing: 0.16em;
}

.svg-title {
  margin-top: 3px;
  color: #f8fafc;
  font-size: 19px;
}

.svg-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 5px 9px;
  margin-top: 8px;
  color: #94a3b8;
  font-size: 9px;
}

.svg-legend span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.swatch {
  width: 10px;
  height: 2px;
  border-radius: 2px;
}

.swatch.ring {
  background: #22d3ee;
}

.swatch.spiral {
  background: #60a5fa;
}

.swatch.wave {
  background: #34d399;
}

.swatch.star {
  background: #fbbf24;
}

.svg-note {
  margin-top: 8px;
  padding-top: 7px;
  border-top: 1px solid rgba(148, 163, 184, 0.14);
  color: #64748b;
  font-size: 9px;
  line-height: 1.45;
}

@media (max-width: 720px) {
  .svg-hud {
    display: none;
  }
}
</style>
