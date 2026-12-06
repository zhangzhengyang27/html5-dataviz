# scripts 目录约定

这个目录混了三类脚本，长期靠文件名猜用途。下面按“谁会被反复调用”分类，新增脚本时请对号入座。

## 1. 构建/发布链路（package.json 引用，勿改名）

| 脚本 | 入口 |
| --- | --- |
| `copy-cesium-deps.mjs` | `npm run build` |
| `split-dist-assets.mjs` | `npm run build:split` / `npm run assets:split` |
| `gen-sitemap.ts` | `npm run build` / `npm run sitemap` |
| `gen-chart-counts.mjs` | `npm run counts:sync` |
| `subset_icons.py` | `npm run icons:subset` |
| `smoke.mjs` | `npm run test:smoke` |

## 2. 可复用的资产生成

- `gen-bigscreen-thumbs.mjs`、`gen-thumbs-webp.mjs`：批量生成/压缩缩略图
- `convert-three-thumbs.mjs`、`convert-webgl-thumbs.mjs`：缩略图格式转换
- `generate-gl-renderer-esm.mjs`：课程版 webpack UMD 渲染器 → ESM
- `audit-public-assets.mjs`：public/ 体积、疑似未引用、重复文件体检（`npm run assets:audit`，加 `--list` 导出复核清单）

这类脚本可以重复执行，输入输出都指向 `public/`，改动前先确认目标目录是否已被清理。

## 3. 一次性迁移/治理（保留追溯，不再维护）

- `audit-*.mjs`：three / webgl / 大屏的存量盘点
- `prune-*.mjs`、`sweep-*.mjs`、`heal-sweep.mjs`：批量裁剪与修复
- `fix-three-titles.mjs`、`three-title-fixes.mjs`、`repair-antv-fallback.mjs`
- `merge-three-teaching-series.mjs`、`aggregate-three-assets.mjs`、`fetch-three-models.mjs`
- `slim-chart-json.mjs`、`gen-three-prune-report.mjs`、`health-three.mjs`

它们记录的是某次迁移的具体处置步骤，依赖当时的目录快照，**不要在新流程里复用**；需要重跑时先读实现确认前提。
其中 `sweep-fallback.mjs`、`slim-chart-json.mjs`、`repair-antv-fallback.mjs` 的作用对象（echarts/antv 示例数据）已于 2026-12-06 下架。

## 4. 本地排查脚本（不纳入版本管理）

`_*.mjs`、`check-*.mjs`、`debug-*.mjs` 属于个人调试产物，用完即删，不提交。仓库里已跟踪的同类文件视为历史遗留，不再新增。

## 新增脚本的最低要求

1. 先在本目录检索是否已有同类能力，避免第 41 个一次性脚本；
2. 长期入口必须挂到 `package.json`，否则放 `scripts/` 根目录只作为一次性工具；
3. 文件头写清：用途、输入、输出、是否可重复执行。
