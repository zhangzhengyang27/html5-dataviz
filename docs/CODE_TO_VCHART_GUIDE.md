# echarts 示例改写为 <v-chart> 规范（子代理执行手册）

## 背景

`src/chart-examples/echarts/` 下示例原本通过 `<EChartDemo :code="...">` 渲染，由 EChartDemo 用 `new Function('myChart','app', code)` 执行官方示例脚本字符串。
现要求统一改为**直接使用全局注册的 `<v-chart>` 组件**渲染（`<v-chart>` 来自 vue-echarts@8，已通过 `app.component('v-chart', VChart)` 全局注册，无需 import）。

## 全局前提（重要）

- `<v-chart>` 已全局注册，`echarts-setup.ts` 已在 `ChartExampleDetailPage` 引入，echarts 可用。
- 模板统一：` <div class="h-full w-full"><v-chart class="h-full w-full" :option="option" autoresize /></div>`
- option 必须是**响应式**：用 `import { ref } from 'vue'`，`const option = ref({...})`。
- 动态更新：`option.value = { ...option.value, ...newPartial }` 或整体替换 `option.value = {...}`。
- 生命周期：`import { ref, onMounted, onBeforeUnmount } from 'vue'`，定时器/事件监听在 `onMounted` 注册，`onBeforeUnmount` 清理（`clearInterval`/`clearTimeout`/移除监听）。

## 改写规则（从 `:code` 脚本到 `<script setup>`）

### 1. option 定义

原脚本里 `option = {...}` → 改成 `const option = ref({...})`，模板用 `:option="option"`（v-chart 接受 ref，会自动解包）。

### 2. myChart.setOption(...) → 更新 option.value

- 初始化：`option.value = {...}`（原 `myChart.setOption` 的首次调用，保留完整对象）
- 后续更新：`option.value = { ...option.value, series: [...] }` 或局部替换。v-chart 会 diff 更新。
- 若原脚本先 `myChart.setOption(baseOption)` 再多次 `.setOption(update)`，`baseOption` 作为初始 `option.value`，后续更新写进定时器/回调。

### 3. setInterval / setTimeout → onMounted + onBeforeUnmount

- 把循环逻辑放进 `onMounted(() => { timer = setInterval(() => { option.value = {...} }, ms) })`
- `onBeforeUnmount(() => clearInterval(timer))`

### 4. myChart.on('click', cb) / 其它事件 → <v-chart @事件>

- `myChart.on('click', fn)` → 模板 `<v-chart @click="onClick" ... />`，`function onClick(params) { ... }`（params 含 dataIndex、name、value 等，等价于原 cb 的 params）。
- 其它事件（mouseover、legendselectchanged 等）同理用 `@事件名`。事件名 camelCase。
- 若需在事件里 `dispatchAction`：通过 `@ready="(inst) => chartRef = inst"` 拿到实例，或在 onClick 里用 `chartRef.value.dispatchAction({...})`。优先用实例引用方式。

### 5. echarts.registerMap / 地图数据

- 若脚本含 `echarts.registerMap('xxx', json)`：在 `<script setup>` 顶部 `import * as echarts from 'echarts'`，然后在 `onMounted` 或顶层直接 `echarts.registerMap('xxx', geoJson)`。geoJson 数据通常来自 `import xxxJson from '...'` 或 `axios` 请求。
- 地图 GeoJSON 文件：项目可能在 `public/` 或 `src/assets/`。先用 `import` 静态引入；若没有，用 fetch 从 `/...json` 路径加载（先看原脚本怎么拿的）。

### 6. echarts-gl / 3D

- 若脚本含 `import 'echarts-gl'` 或用到 `globe`/`geo3D`/`bar3D` 等系列：`import 'echarts-gl'` 必须在 `echarts` import 之后。在 `<script setup>` 顶部加 `import * as echarts from 'echarts'; import 'echarts-gl'`。
- GL 系列 option 直接放进 `option.value` 即可，v-chart 支持。

### 7. axios / fetch 动态数据

- `import axios from 'axios'`（项目已装），在 `onMounted` 里请求，结果更新 `option.value`。
- 若原脚本用 `fetch`，同理。注意异步：先给 `option.value` 一个空/默认结构，数据回来再填。

### 8. 其它 myChart API（resize、getInstanceBy...）

- 用 `@ready="onReady"` 拿实例：`function onReady(inst) { chartInstance.value = inst }`，之后 `chartInstance.value.resize()` 等。v-chart 已 `autoresize`，一般无需手动。

## 禁止事项

- 不要把整个官方脚本字符串原样塞进 `new Function` 后执行（那等于没改，且无法响应式更新）。必须**真正重写为响应式 setup 代码**。
- 不要 import `EChartDemo`。
- 不要保留 `<EChartDemo>` 标签。
- 不要删改原示例的视觉/数据逻辑（系列类型、数据、主题、特效必须保留）。

## 输出格式（每个文件）

```vue
<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
// 如有地图: import * as echarts from 'echarts'
// 如有 gl: import 'echarts-gl'
// 如有网络: import axios from 'axios'

const option = ref({/* 初始 option，来自原脚本 option = {...} 的内容 */})

// 动态逻辑（定时器/事件/网络）在 onMounted 中注册，onBeforeUnmount 清理
</script>

<template>
  <div class="h-full w-full">
    <v-chart class="h-full w-full" :option="option" autoresize />
  </div>
</template>
```

若不写 `lang="ts"` 也可，但推荐保持与现有文件一致（多数无 ts，用普通 `<script setup>`）。

## 质量自检

- 文件不再含 `EChartDemo`、`EChartDemo`、`myChart`、`new Function`。
- `option` 是响应式 ref。
- 所有定时器/监听在卸载时清理。
- 浏览器渲染正常（颜色/系列/动态行为与原示例一致）。
