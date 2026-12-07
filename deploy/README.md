# 分层发布

默认 `pnpm build` 仍然产出单目录 `dist/`，行为不变。示例资产约 775 MB，如果每次发版都全量上传，发布窗口会被拖长；可以改成“应用壳 + 大资产”两层：

```bash
pnpm build:split
# 等价于 pnpm build && node scripts/split-dist-assets.mjs
```

产物：

- `dist/`：应用壳（JS/CSS/字体/缩略图/轻量数据），约 80 MB
- `dist-assets/`：`threejs-official`、`external-examples`、`three-project`、`graphics`、`sc-datav`、`map-geojson`、`granary-3d`、`vendor-rhino3dm`
- `dist/asset-layers.json`：本次分层的目录、文件数、体积，供发布脚本核对

部署时把两个目录挂到**同一个域名**下，URL 不需要改，运行时仍是同源请求（符合内网零外链）：

```
/srv/dataviz/app      ← dist/
/srv/dataviz/assets   ← dist-assets/
```

Nginx 参考 `deploy/nginx.conf.example`。首次接入建议先发一次完整 `dist/`，确认线上正常后再切换到分层目录，避免只上传了应用壳导致示例 404。

本地已用该配置做过端到端验证：应用壳 59.7 MB + 大资产 839.1 MB，首页、图表库、glTF 详情、分片数据、three 详情、大屏 6 条路由 0 个 4xx；`/assets/*`、大资产、`index.html` 分别命中 immutable、7 天、no-cache。（当时的 `echarts-data` 仍列为大资产目录；2026-12 下架后它只剩业务大屏运行时读取的 china.json，已归回应用壳。）

体积在 2026-12 重新测量（echarts/antv 示例下架后，`split-dist-assets.mjs --dry-run`）：应用壳 80.2 MB（含 Cesium 运行时约 30 MB 与 china.json 等轻量数据）+ 大资产 774.9 MB。这一轮只量了体积，没有重做上面的路由验证。

## 更新策略

- 应用壳：每次发版覆盖 `app/`，`/assets/*` 带 hash，可长缓存
- 大资产：只在示例资产变更时上传；`rsync -a` 增量同步，不要默认 `--delete`
- 缓存：大资产文件名没有内容 hash，示例 nginx 用 7 天 + ETag；不要设 `immutable`

## 边界

- 分层只改变发布单元，不减少总托管体积；要减少总体积仍需要外置对象存储或裁剪资产
- 如果部署平台只接受单一目录（如某些静态托管），不要用 `build:split`
- `dist-assets/` 不要提交到 git，按构建产物处理
