<template>
  <div class="graphics-root" ref="gContainer">
    <canvas width="512" height="512"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import {Renderer, Program, Geometry, Transform, Mesh} from '@webgl-examples/jsm-compat/graphics/common/lib/ogl/index.mjs'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'

const gContainer = ref<HTMLElement | null>(null)
const gfxLoadedScripts: any[] = []
const { runInit, trackGL } = useGraphicsRuntime(gfxLoadedScripts)




async function initGraphicsExample() {
  {
    const vertex = `
          attribute vec2 position;
    
          void main() {
            gl_PointSize = 10.0;
            float scale = 1.0 / 256.0;
            mat3 projectionMatrix = mat3(
              scale, 0, 0,
              0, -scale, 0,
              -1, 1, 1
            );
            vec3 pos = projectionMatrix * vec3(position, 1);
            gl_Position = vec4(pos.xy, 0, 1);
          }
        `;
    
        const fragment = `
          precision highp float;
          void main() {
            gl_FragColor = vec4(1, 0, 0, 1);
          }
        `;
    
        const canvas = gContainer.value!.querySelector('canvas') as HTMLCanvasElement;
        const renderer = new Renderer({
          canvas,
          width: 512,
          height: 512,
        });
    
        const gl = renderer.gl;
        trackGL(gl);
        gl.clearColor(1, 1, 1, 1);
    
        const program = new Program(gl, {
          vertex,
          fragment,
        });
    
        const geometry = new Geometry(gl, {
          position: {size: 2,
            data: new Float32Array(
              [
                100, 100,
                100, 200,
                200, 150,
                300, 200,
                300, 100,
              ],
            )},
        });
    
        const scene = new Transform();
        const polyline = new Mesh(gl, {geometry, program, mode: gl.LINE_STRIP});
        polyline.setParent(scene);
    
        renderer.render({scene});
  }
}

onMounted(() => {
  runInit(initGraphicsExample).catch(err => {
    console.error('Graphics example init failed:', err)
  })
})

// cleanup is handled by useGraphicsRuntime
// onUnmounted not needed
</script>