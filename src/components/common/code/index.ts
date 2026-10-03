/**
 * 代码块组件统一入口
 *
 * - CodeBlock: 静态代码块（Shiki 高亮，跟随主题）
 * - CommonCodeBlock: 极简纯文本代码块（无高亮，用于日志输出等场景）
 *
 * 使用方式：
 *   import { CodeBlock } from '@/components/common/code'
 */
import CodeBlock from './CodeBlock.vue'
import CommonCodeBlock from './CommonCodeBlock.vue'

export { CodeBlock, CommonCodeBlock }
export type { CodeBlockVariant } from './CodeBlock.vue'
