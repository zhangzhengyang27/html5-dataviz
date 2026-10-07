import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

// 约定：凡 script 里显式 import element-plus 组件本体（element-plus/es/components/*/index.mjs，
// vitest 下 ElementPlusResolver 不生效才这么写），该组件的 theme-chalk 样式必须有来源——
// 要么 main.ts 全局引入，要么同文件成对引入。组件本体不带样式，缺了样式来源 =
// 该组件全站裸奔（5f80b53 后分页器竖排/骨架屏无样式即此因，详见该提交）。
// 此测试锁死「显式 import 组件必须成对补样式」这条约定。

const SRC = join(process.cwd(), 'src')
const COMPONENT_RE = /element-plus\/es\/components\/([a-z-]+)\/index\.mjs/g
const STYLE_OF = (name: string) => `element-plus/es/components/${name}/style/css`

function walkSourceFiles(dir: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue
      files.push(...walkSourceFiles(full))
    } else if (/\.(vue|ts)$/.test(entry.name) && !/\.test\.ts$/.test(entry.name)) {
      files.push(full)
    }
  }
  return files
}

const mainTs = readFileSync(join(SRC, 'main.ts'), 'utf8')

describe('element-plus 显式引入的组件样式来源', () => {
  it('每个显式 import 的组件都能解析到 theme-chalk 样式', () => {
    const unstyled: string[] = []
    for (const file of walkSourceFiles(SRC)) {
      const code = readFileSync(file, 'utf8')
      const names = [...code.matchAll(COMPONENT_RE)].map((m) => m[1])
      for (const name of new Set(names)) {
        const styledInFile = code.includes(STYLE_OF(name))
        const styledInMain = mainTs.includes(STYLE_OF(name))
        if (!styledInFile && !styledInMain) {
          unstyled.push(`${relative(SRC, file)} 缺 ${name} 的样式来源`)
        }
      }
    }
    expect(unstyled).toEqual([])
  })
})
