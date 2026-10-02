import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    AutoImport({ resolvers: [ElementPlusResolver()] }),
    Components({ resolvers: [ElementPlusResolver()] }),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@ioftv': resolve(__dirname, 'src/views/bigscreen/ioftv-screen'),
    },
  },
  build: {
    target: 'esnext',
    rollupOptions: {
      output: {
        manualChunks(id) {
          // 仅归组三方依赖；src 代码（含按库懒加载的图表 JSON）不进 vendor 桶
          if (!id.includes('node_modules')) return undefined
          if (id.includes('echarts-gl')) return 'echarts-gl-vendor'
          if (id.includes('/echarts') || id.includes('vue-echarts') || id.includes('@echarts-x'))
            return 'echarts-vendor'
          if (id.includes('@antv')) return 'antv-vendor'
          if (id.includes('/three')) return 'three-vendor'
          // 框架运行时独立成 chunk：此前 Vue 运行时被并进 echarts-vendor，
          // 导致入口 chunk 静态依赖并 modulepreload 了 9.3MB 的 echarts
          if (
            id.includes('/@vue/') ||
            id.includes('/vue/') ||
            id.includes('vue-router') ||
            id.includes('/pinia/') ||
            id.includes('@vueuse') ||
            id.includes('element-plus') ||
            id.includes('/dayjs/')
          )
            return 'vendor'
          return undefined
        },
      },
    },
  },
})
