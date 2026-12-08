import {cubehelix} from '@webgl-examples/jsm-compat/mygrapics/common/lib/color/cubehelix/index.js';

export function mountCubehelix(canvas) {
const ctx = canvas.getContext('2d');
let stopped = false;

ctx.translate(0, 256);
ctx.scale(1, -1);

const color = cubehelix();
const T = 2000;

function update(t) {
  // 组件切走后 canvas 已脱离文档，继续跑只会空转占帧；下一帧自然退出即可。
  if (stopped || !canvas.isConnected) return
  const p = 0.5 + 0.5 * Math.sin(t / T);
  ctx.clearRect(0, -256, 512, 512);
  const {r, g, b} = color(p);
  ctx.fillStyle = `rgb(${255 * r},${255 * g},${255 * b})`;
  ctx.beginPath();
  ctx.rect(20, -20, 480 * p, 40);
  ctx.fill();
  window.ctx = ctx;
  requestAnimationFrame(update);
}

update(0);
return () => { stopped = true }
}
