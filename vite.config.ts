import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue(), tailwindcss(), AutoImport({ resolvers: [ElementPlusResolver()] }), Components({ resolvers: [ElementPlusResolver()] })],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@ioftv': resolve(__dirname, 'src/views/bigscreen/ioftv-screen'),
      // three 示例库（迁移自 curio）的壳组件/共享件引用别名，深度无关
      '@three-examples': resolve(__dirname, 'src/chart-examples/three'),
      // webgl/graphics/mygrapics 示例库（迁移自 curio）同款别名
      '@webgl-examples': resolve(__dirname, 'src/chart-examples/webgl'),
      // cesium 示例库（迁移自 curio）同款别名：78 个组件经共享壳引用此别名
      '@cesium-examples': resolve(__dirname, 'src/chart-examples/cesium'),
      // curio 转换稿存在裸 import '/graphics/...'（public ESM，vite 8/Rolldown 容忍、
      // vite 5/rollup 拒绝）——alias 到文件系统路径进 bundle，dev/prod 行为一致
      '/graphics/assets/external/spritejs.esm.js': resolve(__dirname, 'public/graphics/assets/external/spritejs.esm.js'),
      '/graphics/assets/external/sprite-extend-3d.esm.js': resolve(__dirname, 'public/graphics/assets/external/sprite-extend-3d.esm.js'),
      // ?url 取 URL 用（见 github-contributions 组件）
      '@spritejs-esm-url': resolve(__dirname, 'public/graphics/assets/external/spritejs.esm.js'),
      '@sprite-extend-3d-url': resolve(__dirname, 'public/graphics/assets/external/sprite-extend-3d.esm.js'),
      // npm three@0.186 已移除 ecsy；3 个 webxr 手势示例仍需，用 curio 快照续命
      'three/examples/jsm/libs/ecsy.module.js': resolve(__dirname, 'src/chart-examples/three/vendor/ecsy.module.js'),
      // three 官方 TTFLoader/demuxer_mp4 裸写 jsdelivr CDN import（会被 rollup 提升进
      // ExampleScene 共享 chunk，导致几乎所有示例页面发外链）——alias 到 npm 包外链清零
      'https://cdn.jsdelivr.net/npm/opentype.js@1.3.4/+esm': resolve(__dirname, 'node_modules/opentype.js/dist/opentype.module.js'),
      'https://cdn.jsdelivr.net/npm/mp4box@2.3.0/+esm': resolve(__dirname, 'node_modules/mp4box/dist/mp4box.all.mjs'),
      // AmmoPhysics 运行时 import CDN 的 ammo.wasm（alias 拦不住运行时字符串）——
      // 本地化副本改 AMMO_PATH，wasm 资产在 public/vendor-ammo/
      'three/examples/jsm/physics/AmmoPhysics.js': resolve(__dirname, 'src/chart-examples/three/vendor/AmmoPhysics.js'),
      // 组件源码级 CDN 静态 import → npm 包（外链清零）
      'https://cdn.jsdelivr.net/npm/lottie-web@5.13.0/+esm': resolve(__dirname, 'node_modules/lottie-web/build/player/lottie.js'),
      'https://cdn.jsdelivr.net/npm/@gsimone/three-raycaster-helper@0.1.0/dist/gsimone-three-raycaster-helper.esm.js': resolve(__dirname, 'node_modules/@gsimone/three-raycaster-helper/dist/gsimone-three-raycaster-helper.esm.js'),
      'https://cdn.jsdelivr.net/npm/@jgphilpott/polyslice@26.4.0/dist/index.browser.esm.js': resolve(__dirname, 'node_modules/@jgphilpott/polyslice/dist/index.browser.esm.js'),
    },
  },
  // dev 依赖预构建目标升到 esnext：three 官方包（capabilities/WebGPU.js 等）含顶层
  // await，默认 target 下 esbuild 预构建直接崩（build 侧本就有 build.target: esnext）
  optimizeDeps: {
    esbuildOptions: { target: 'esnext' },
  },
  build: {
    target: 'esnext',
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Vite 的 preload helper 是虚拟模块（\0vite/preload-helper），不属于任何三方包。
          // 若放任 Rollup 把它并进 cesium-vendor，入口会为了 import helper 而静态依赖
          // 整个 cesium 桶，cesium 桶又依赖 three——首屏被迫预加载 5.9MB 根本用不到的代码。
          // 显式归到 vendor（入口本来就要加载）切断这条链。
          if (id.includes('vite/preload-helper')) return 'vendor'
          // 仅归组三方依赖；src 代码（含按库懒加载的图表 JSON）不进 vendor 桶
          if (!id.includes('node_modules')) return undefined
          if (id.includes('echarts-gl')) return 'echarts-gl-vendor'
          if (id.includes('/echarts') || id.includes('vue-echarts') || id.includes('@echarts-x'))
            return 'echarts-vendor'
          if (id.includes('@antv')) return 'antv-vendor'
          // cesium npm 包子集（cesium-transform-controls 的裸 'cesium' 导入，与 curio
          // 行为一致不经 shim）独立成懒加载 chunk，仅 TransformControlsExample 页面加载
          if (id.includes('/cesium')) return 'cesium-vendor'
          if (id.includes('/three')) return 'three-vendor'
          // 框架运行时独立成 chunk：此前 Vue 运行时被并进 echarts-vendor，
          // 导致入口 chunk 静态依赖并 modulepreload 了 9.3MB 的 echarts
          // 注意：不要把 element-plus 整包塞进 vendor。否则所有懒加载页面用到的
          // Table/DatePicker 都会被并进入口预加载的 vendor（实测多出 ~1MB）；
          // 交给 Rollup 按实际引用分到对应路由 chunk，首屏只带当前组件。
          if (
            id.includes('/@vue/') ||
            id.includes('/vue/') ||
            id.includes('vue-router') ||
            id.includes('/pinia/') ||
            id.includes('@vueuse')
          )
            return 'vendor'
          return undefined
        },
      },
    },
  },
})
