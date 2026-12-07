import { describe, expect, it } from 'vitest'
import { GITHUB_REPO_BASE, isPlaceholderRepoBase } from '../siteLinks'

describe('siteLinks', () => {
  it('配置必须是 github.com 的仓库根 URL（推上 GitHub 后改 siteLinks.ts 一行即可生效）', () => {
    expect(GITHUB_REPO_BASE).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+$/)
  })

  it('能识别 your-name 占位仓库，避免渲染 404 的 issue 链接', () => {
    expect(isPlaceholderRepoBase('https://github.com/your-name/html5-dataviz')).toBe(true)
    expect(isPlaceholderRepoBase('https://github.com/devcanvas/html5-dataviz')).toBe(false)
  })
})
