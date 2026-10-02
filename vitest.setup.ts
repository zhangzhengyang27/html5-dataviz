import { vi } from 'vitest'

// useToast 显式引入了 ElMessage 的样式模块；element-plus 在 vitest 下被外置化，
// 其内部 CSS 无法被 node 加载。这里全局 stub 掉该样式模块（样式不影响单测逻辑）。
vi.mock('element-plus/es/components/message/style/css', () => ({}))
