# three 示例库（迁移自 curio）

本目录是 Three.js 三维示例库，2026-10-04 起从 curio 项目（Desktop/curio，本机仓库，无 remote）分批迁入，作为站点第三个图表库（`/charts/three`）。

## 布局约定

```
three/
├── ExampleScene.vue          # 壳组件（迁移自 curio components/ExampleScene.vue，改 1 处 import）
├── stage/                    # 壳的配套 composables（迁移自 curio src/composables、src/three）
│   ├── useExampleStage.ts    # 场景装配 + 清理（多 1 处 forceContextLoss，见文件头注释）
│   ├── useRenderLoop.ts      # rAF 循环（原样）
│   └── gc.ts                 # Object3D 递归 dispose（原样）
├── threejs-lesson/<分类>/<id>.vue
└── granary-3d/…
```

- 示例组件按 `{id}.vue` 命名落盘（对齐 echarts/antv 既有约定），目录层级镜像 curio，
  因此组件内 `../../ExampleScene.vue`、`../messageData` 等相对导入**原样生效**。
- 文件与 curio 上游保持一致（拷贝不注入改动），便于对照上游修复单个示例。
  已知偏差：本项目 tsconfig 的 `noUnusedLocals/noUnusedParameters` 比 curio 严格，
  试点 30 条中 5 个文件做了 6 处微修（未用变量/参数改名或补 `: any`——
  granary-3d.vue、machineRoom.vue、tank.vue、universe.vue、shaderMaterialTest.vue、memory02.vue）；
  批量迁移若同类报错增多，再考虑迁移脚本自动改写或在 tsconfig 层面收敛。
- 壳组件经相对路径被示例引用；`ExampleScene.vue` 本身不是示例条目，
  出现在 charts-data 的 SFC id 集合里属预期（无同名 JSON 条目即可）。

## 再生成 / 扩量

```bash
node scripts/gen-three-registry.mjs --source threejs-lesson,granary-3d   # 已迁源
node scripts/gen-three-registry.mjs --source threejs-official            # P1 扩量
```

脚本职责：curio registry 解析（容忍手写分片的尾随逗号）→ 组件拷贝改名 →
`src/data/charts/three.json` 按 source 合并（幂等）→ 静态路径扫描式资产裁剪拷贝 →
id 唯一性 / 组件存在 / 封面存在校验。

## 防线

- `src/data/charts/__tests__/three-data.test.ts`：three.json ↔ manifest ↔ 封面文件三方一致。
- `charts-data.test.ts`：id↔SFC 守恒、元数据 schema（three 段已并入 FILES）。
- 运行时资产在 `public/` 下**沿用 curio 原路径**（`/external-examples/…`、`/granary-3d/…`、
  `/example-thumbs/…`），只拷被引用文件（引用裁剪）——404 由 smoke/audit 的 HTTP≥400 检测兜底。
