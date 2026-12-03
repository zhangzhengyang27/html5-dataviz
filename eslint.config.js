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
      'public/**',
      // 本地化图表示例（由 server/scripts/gen-echarts-local.ts / gen-charts-local.ts 生成）
      'src/chart-examples/**',
    ],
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
      // 允许 @ts-nocheck：演示类目录需要豁免严格类型检查
      '@typescript-eslint/ban-ts-comment': 'off',
      // 严格化：no-explicit-any 提升为 error
      '@typescript-eslint/no-explicit-any': 'error',
      'preserve-caught-error': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  // 迁移自第三方的大屏（ioftv-screen）：API/工具层用 any 承载异构接口返回，
  // 一次性替换成本过高。先降级为 warn，让这些文件进入 lint 视野，新增代码仍会被提示。
  {
    files: ['src/views/bigscreen/ioftv-screen/**'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },

  // Node.js 脚本（scripts/ 目录）
  // 注意：此规则块必须放在全局规则调整之后，否则豁免会被全局规则覆盖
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

  // Prettier 兼容（必须最后，关闭与 Prettier 冲突的规则）
  prettierConfig
)
