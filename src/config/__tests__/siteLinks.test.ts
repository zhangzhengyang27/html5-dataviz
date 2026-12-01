import { describe, expect, it } from 'vitest'
import { GITHUB_REPO_BASE, githubSourceUrl, isPlaceholderRepoBase } from '../siteLinks'

describe('githubSourceUrl', () => {
  it('拼接 blob/main 前缀，兼容带或不带前导斜杠的路径', () => {
    const expected = `${GITHUB_REPO_BASE}/blob/main/src/chart-examples/three/x.vue`
    expect(githubSourceUrl('src/chart-examples/three/x.vue')).toBe(expected)
    expect(githubSourceUrl('/src/chart-examples/three/x.vue')).toBe(expected)
  })

  it('配置必须是 github.com 的仓库根 URL（推上 GitHub 后改 siteLinks.ts 一行即可生效）', () => {
    expect(GITHUB_REPO_BASE).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+$/)
  })

  it('能识别 your-name 占位仓库，避免渲染 404 的「查看代码」', () => {
    expect(isPlaceholderRepoBase('https://github.com/your-name/html5-dataviz')).toBe(true)
    expect(isPlaceholderRepoBase('https://github.com/devcanvas/html5-dataviz')).toBe(false)
  })
})
