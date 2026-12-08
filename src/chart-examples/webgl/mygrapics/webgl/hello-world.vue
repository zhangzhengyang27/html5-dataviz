<template>
  <div class="mygrapics-root" ref="mgContainer">
    <canvas width="300" height="300"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'

const mgContainer = ref<HTMLElement | null>(null)
const { runInit, getGL } = useGraphicsRuntime()

async function initMyGrapicsExample() {
  {
    const canvas = mgContainer.value!.querySelector('canvas') as HTMLCanvasElement;
        const gl = getGL(canvas)!;
        
        const vertex = `
          attribute vec2 position;
          varying vec3 color;
    
          void main() {
            gl_PointSize = 1.0;
            color = vec3(0.5 + position * 0.5, 0.0);
            gl_Position = vec4(position * 0.5, 1.0, 1.0);
          }
        `;
    
        const fragment = `
          precision mediump float;
          varying vec3 color;
    
          void main()
          {
            gl_FragColor = vec4(color, 1.0);
          }    
        `;
    
        const vertexShader = gl.createShader(gl.VERTEX_SHADER)!;
        gl.shaderSource(vertexShader, vertex);
        gl.compileShader(vertexShader);
        if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
            throw new Error('着色器编译失败: ' + gl.getShaderInfoLog(vertexShader))
        }
    
        const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER)!;
        gl.shaderSource(fragmentShader, fragment);
        gl.compileShader(fragmentShader);
        if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
            throw new Error('着色器编译失败: ' + gl.getShaderInfoLog(fragmentShader))
        }
    
    
        const program = gl.createProgram();
        gl.attachShader(program, vertexShader);
        gl.attachShader(program, fragmentShader);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            throw new Error('着色器程序链接失败: ' + gl.getProgramInfoLog(program))
        }
        gl.useProgram(program);
    
        const points = new Float32Array([
          -1, -1,
          0, 1,
          1, -1,
        ]);
    
        const bufferId = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, bufferId);
        gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    
        const vPosition = gl.getAttribLocation(program, 'position');
        gl.vertexAttribPointer(vPosition, 2, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(vPosition);
    
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, points.length / 2);
  }
}

onMounted(() => {
  runInit(initMyGrapicsExample).catch(err => {
    console.error('MyGrapics example init failed:', err)
  })
})

</script>