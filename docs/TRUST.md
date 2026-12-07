# DevCanvas Dataviz 可信徽章

可信徽章回答一个具体问题：**这个示例在当前构建里能不能正常跑？**
它不评价设计质量、数据口径正确性或业务合规性。

## 覆盖范围

Top 60 代表性示例，按库分配：

| 库 | 审计数 |
| --- | ---: |
| Three.js | 20 |
| WebGL | 15 |
| Cesium | 15 |
| 大屏模板 | 10 |

未进入 Top 60 的示例不显示徽章，也不代表“不可用”，只表示尚未审计。

当前结果：**54 条已验证 / 5 条部分验证 / 1 条已知问题**。Three.js、WebGL 与大屏模板全部已验证；部分验证与已知问题都出在 Cesium 的冷启动场景。

## 状态定义

- **已验证（ok）**：页面可打开，存在 canvas 或 SVG 图形节点，无渲染失败文案。
- **部分验证（degraded）**：自动审计未在超时内确认渲染，或控制台有告警；需要人工复核。
- **已知问题（broken）**：存在可复现的运行时错误。必须写 `notes` 说明原因。

当前唯一确认的 broken 是 `cesium/transformControls`：设备不支持 per-instance 顶点纹理，Cesium 已停止渲染。

## 字段

`src/data/trust/<library>.json`，每条记录：

- `library` / `id` / `title`
- `verifiedAt`：审计日期
- `verifiedBy`：`automated` 或 `manual`
- `runtimeStatus`：`ok` / `degraded` / `broken`
- `libVersion` / `license`
- `bundleSizeKb`：per-example 体积；当前构建未按示例拆分，统一为 `null`
- `sourceUrl`：上游示例地址（有则展示）
- `a11y`：键盘、对比度、色盲；当前默认值表示尚未审计
- `notes`：只会写自动审计能证明的结论

## 生成与校验

```bash
pnpm tsx scripts/gen-trust.ts   # 从 scripts/trust-audit-results.json 生成
pnpm validate:trust            # 字段完整、id 存在、日期/许可合法
```

`scripts/audit-trust.ts` 用 Playwright 做冒烟审计。Cesium 冷启动在 3 并发下容易超时，
因此 Cesium 的 `degraded` 不能当作 broken；只有人工复检确认的运行时错误才标 broken。

## 展示位置

- 图表库 / 大屏列表：缩略图右上角徽章，hover 显示验证日期与说明
- 图表详情页：点右上角徽章展开可信信息面板；“报告失效”在仓库已配置时直接打开
  GitHub issue（预填诊断信息），未配置时复制一份可直接粘贴的诊断文本
- 大屏详情页：右上角徽章
- 列表筛选：`只看已验证`，只保留 `ok`，不把 `degraded` 混进可信筛选

## 明确不做

- 不把自动冒烟写成“官方认证”
- 不为未审计示例生成徽章
- 不伪造 bundle size、无障碍结论或上游许可
- 不将 `degraded` 当作 broken 下架示例
