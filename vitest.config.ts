import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { '@': resolve(__dirname, 'src') } },
  test: {
    environment: 'happy-dom',
    globals: true,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    setupFiles: ['vitest.setup.ts'],
    // 图表库 JSON 体量大（d3 约 11.6MB），懒加载导入在 node 下偏慢，放宽默认超时
    testTimeout: 20_000,
  },
})
