import { describe, expect, it } from 'vitest'
import { escapeHtml, highlightCode } from '../highlighter'

describe('highlighter', () => {
  it('按需加载语言后输出带 token 的 Shiki HTML', async () => {
    const html = await highlightCode('const answer = 42', 'javascript', 'github-dark')
    expect(html).toContain('class="shiki github-dark"')
    expect(html).toMatch(/<span style="color:/)
  }, 20000)

  it('未知语言降级为纯文本并转义 HTML', async () => {
    const html = await highlightCode('<script>alert(1)</script>', 'unknown-lang')
    expect(html).toContain('shiki-plain')
    expect(html).toContain('&lt;script&gt;')
    expect(html).not.toContain('<script>')
  })

  it('escapeHtml 覆盖常见危险字符', () => {
    expect(escapeHtml(`<a href="x">&'`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#039;')
  })
})
