/**
 * 站点外链配置。
 *
 * 仓库推上 GitHub 后仅需改 GITHUB_REPO_BASE 一行，图表库详情页（three/webgl 沉浸态）
 * 的「查看代码」即指向对应示例源文件——文件路径在构建期随 import.meta.glob 解析固定，
 * 与仓库目录结构一致（src/chart-examples/...）。
 */
export const GITHUB_REPO_BASE = 'https://github.com/your-name/html5-dataviz'

export function githubSourceUrl(filePath: string): string {
  return `${GITHUB_REPO_BASE}/blob/main/${filePath.replace(/^\//, '')}`
}
