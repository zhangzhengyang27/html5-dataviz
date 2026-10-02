import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import pluginVue from 'eslint-plugin-vue'
import prettierConfig from 'eslint-config-prettier'
import globals from 'globals'

export default tseslint.config(
  {
    ignores: [
      'dist',
      'node_modules',
      '*.d.ts',
      'server/**',
      'public/**',
      '.worktrees/**',
      'src/transform/**',
      // 本地化图表示例（由 server/scripts/gen-echarts-local.ts / gen-charts-local.ts 生成）
      'src/chart-examples/**',
      // 遗留大屏实现（与主项目同口径豁免）
      'src/views/bigscreen/**',
      '_downloads/**',
      '备份/**',
      'scripts/.backup/**',
      // 图表示例原始数据源目录（apex/chartjs 的 JS 数据文件，非项目代码）
      'scripts/.chart-src/**',
    ],
  },

  // 全局 TS parser 配置：项目根与 server/ 各有一个 tsconfig.json，
  // 必须显式指定 tsconfigRootDir，否则 parser 无法确定候选目录
  {
    languageOptions: {
      parserOptions: {
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // 全局基础规则
  js.configs.recommended,

  // TypeScript 规则
  ...tseslint.configs.recommended,

  // Vue 规则 + 为 .vue 文件中的 <script> 启用 TS 解析
  ...pluginVue.configs['flat/essential'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: pluginVue.parser,
      parserOptions: {
        parser: tseslint.parser,
        tsconfigRootDir: import.meta.dirname,
      },
      globals: globals.browser,
    },
    rules: {
      'vue/multi-word-component-names': 'off',
      'vue/no-reserved-component-names': 'off',
      'vue/no-side-effects-in-computed-properties': 'off',
    },
  },

  // 为 .ts/.js 文件添加浏览器 globals
  {
    files: ['**/*.ts', '**/*.js'],
    languageOptions: {
      globals: globals.browser,
    },
  },

  // 全局规则调整
  {
    rules: {
      '@typescript-eslint/no-unused-expressions': 'off',
      'no-empty': 'off',
      'no-useless-assignment': 'off',
      'no-prototype-builtins': 'off',
      '@typescript-eslint/no-this-alias': 'off',
      // 允许 @ts-nocheck：演示类目录（gsap/canvas/tailwind 等内联库或运行时）需要豁免严格类型检查
      '@typescript-eslint/ban-ts-comment': 'off',
      // 严格化：no-explicit-any 提升为 error；遗留大文件通过下方 scoped 块阶段性豁免
      '@typescript-eslint/no-explicit-any': 'error',
      'preserve-caught-error': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  // Node.js 脚本（scripts/ 目录）
  // 注意：此规则块必须放在全局规则调整之后，否则 no-unused-vars 等豁免会被全局规则覆盖
  {
    files: ['scripts/**'],
    languageOptions: {
      globals: {
        ...globals.node,
        Set: 'readonly',
        Promise: 'readonly',
        JSON: 'readonly',
        URL: 'readonly',
        fetch: 'readonly',
      },
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      'no-undef': 'off',
    },
  },

  // Canvas 示例文件放宽规则
  {
    files: ['**/canvas-examples/**/*.{vue,ts}'],
    rules: {
      '@typescript-eslint/no-unused-vars': 'off',
      'no-undef': 'off',
    },
  },

  // 遗留大文件阶段性豁免 no-explicit-any（待后续批次迁移后移除）：
  // - ElsaMagicEffect.vue：内联无类型 Proton 粒子库
  {
    files: ['src/views/canvas-examples/vanilla-canvas/ElsaMagicEffect.vue'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },

  // Volt 主题包装组件 — 空接口用于声明 props 类型，无需新增成员
  {
    files: ['src/components/volt/**'],
    rules: {
      '@typescript-eslint/no-empty-object-type': 'off',
    },
  },

  // Prettier 兼容（必须最后，关闭与 Prettier 冲突的规则）
  prettierConfig
)
