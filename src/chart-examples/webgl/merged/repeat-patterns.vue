<!--
  合并示例：造型函数平铺图案（吸收 mygrapics/shaping-functions 3 条同构课时）
  原条目：circle-repeat（圆形平铺）/ line-repeat（线条平铺）/ triangle-repeat（三角平铺）
  三条课时同一全屏 quad + uv 顶点，仅片元着色器里的距离场函数不同。切换条换
  Program；着色器源码原样保留三种距离场实现。
-->
<template>
  <div ref="rootRef" class="merged-root">
    <canvas width="512" height="512"></canvas>
    <div class="mode-bar">
      <button
        v-for="p in PATTERNS"
        :key="p.label"
        class="mode-pill"
        :class="{ active: p.label === activeLabel }"
        type="button"
        @click="switchPattern(p.label)"
      >
        {{ p.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Renderer as GlRenderer } from '@webgl-examples/jsm-compat/mygrapics/common/lib/ogl/core/Renderer.js'

const activeLabel = ref('圆环平铺')
const rootRef = ref<HTMLElement | null>(null)
let renderer: any = null
let programs: Record<string, any> = {}

const vertex = `
  attribute vec2 a_vertexPosition;
  attribute vec2 uv;

  varying vec2 vUv;

  void main() {
    gl_PointSize = 1.0;
    vUv = uv;
    gl_Position = vec4(a_vertexPosition, 1, 1);
  }
`

const FRAGMENTS: Record<string, string> = {
  圆环平铺: `
    #ifdef GL_ES
    precision highp float;
    #endif

    varying vec2 vUv;

    void main() {
      float d = distance(vUv, vec2(0.5));
      d = fract(20.0 * d);
      gl_FragColor.rgb = (smoothstep(0.45, 0.5, d) - smoothstep(0.5, 0.55, d)) * vec3(1.0);
      gl_FragColor.a = 1.0;
    }
  `,
  线条平铺: `
    #ifdef GL_ES
    precision highp float;
    #endif

    varying vec2 vUv;

    void main() {
      vec3 line = vec3(1, 1, 0);
      float d = abs(cross(vec3(vUv, 0), normalize(line)).z);
      d = fract(20.0 * d);
      gl_FragColor.rgb = (smoothstep(0.45, 0.5, d) - smoothstep(0.5, 0.55, d)) * vec3(1.0);
      gl_FragColor.a = 1.0;
    }
  `,
  三角平铺: `
    #ifdef GL_ES
    precision highp float;
    #endif

    varying vec2 vUv;

    float line_distance(in vec2 st, in vec2 a, in vec2 b) {
      vec3 ab = vec3(b - a, 0);
      vec3 p = vec3(st - a, 0);
      float l = length(ab);
      return cross(p, normalize(ab)).z;
    }

    float seg_distance(in vec2 st, in vec2 a, in vec2 b) {
      vec3 ab = vec3(b - a, 0);
      vec3 p = vec3(st - a, 0);
      float l = length(ab);
      float d = abs(cross(p, normalize(ab)).z);
      float proj = dot(p, ab) / l;
      if(proj >= 0.0 && proj <= l) return d;
      return min(distance(st, a), distance(st, b));
    }

    float triangle_distance(in vec2 st, in vec2 a, in vec2 b, in vec2 c) {
      float d1 = line_distance(st, a, b);
      float d2 = line_distance(st, b, c);
      float d3 = line_distance(st, c, a);

      if(d1 >= 0.0 && d2 >= 0.0 && d3 >= 0.0 || d1 <= 0.0 && d2 <= 0.0 && d3 <= 0.0) {
        return -min(abs(d1), min(abs(d2), abs(d3)));
      }

      return min(seg_distance(st, a, b), min(seg_distance(st, b, c), seg_distance(st, c, a)));
    }

    void main() {
      float d = triangle_distance(vUv, vec2(0.3), vec2(0.5, 0.7), vec2(0.7, 0.3));
      d = fract(20.0 * abs(d));
      gl_FragColor.rgb = vec3(d);
      gl_FragColor.a = 1.0;
    }
  `,
}

const PATTERNS = Object.keys(FRAGMENTS).map((label) => ({ label }))

onMounted(() => {
  const canvasEl = rootRef.value!.querySelector('canvas') as HTMLCanvasElement
  renderer = new GlRenderer(canvasEl)

  programs = {}
  for (const [label, fragment] of Object.entries(FRAGMENTS)) {
    programs[label] = renderer.compileSync(fragment, vertex)
  }
  renderer.useProgram(programs[activeLabel.value])
  renderer.setMeshData([
    {
      positions: [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ],
      attributes: {
        uv: [
          [0, 0],
          [0, 1],
          [1, 1],
          [1, 0],
        ],
      },
    },
  ])
  renderer.render()
})

function switchPattern(label: string) {
  if (label === activeLabel.value || !renderer) return
  activeLabel.value = label
  renderer.useProgram(programs[label])
  renderer.render()
}
</script>

<style scoped>
.merged-root {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #000;
}

.mode-bar {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 10;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.mode-pill {
  padding: 4px 10px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  color: rgba(255, 255, 255, 0.85);
  font-size: 12px;
  cursor: pointer;
}

.mode-pill.active {
  background: rgba(255, 210, 0, 0.9);
  border-color: transparent;
  color: #222;
}
</style>
