/**
 * 站点外链配置。
 *
 * GITHUB_REPO_BASE 用于「报告失效」跳 GitHub issue（TrustPanel）。仓库推上
 * GitHub 后仅需改这一行。
 */
export const GITHUB_REPO_BASE = 'https://github.com/zhangzhengyang27/html5-dataviz'

/**
 * 仓库地址是否仍是模板占位（your-name）。
 * 未配置时不渲染 issue 链接，改为在本地复制诊断文本——指向 404 的按钮比没有按钮更伤害可信度。
 */
export function isPlaceholderRepoBase(base: string): boolean {
  return /^https:\/\/github\.com\/your-name\//.test(base)
}

export const isGithubRepoConfigured = !isPlaceholderRepoBase(GITHUB_REPO_BASE)
