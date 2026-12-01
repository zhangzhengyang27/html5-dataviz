import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { VChart } from './utils/v-chart'
import './styles/material-symbols.css'
import './styles/fonts.css'
// element-plus 组件样式（组件本体在 SFC 内显式引入；显式 import 会让
// ElementPlusResolver 不再注入样式，故全局样式必须成对补齐——见
// element-plus-styles.test.ts 守卫）
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/input/style/css'
// Pagination/SkeletonGrid（el-pagination 内部依赖链自带 input/select，覆盖翻页 jumper 与 sizes 下拉）
import 'element-plus/es/components/pagination/style/css'
import 'element-plus/es/components/skeleton/style/css'
import './assets/main.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)
// 各大屏与示例沙箱模板里的 <v-chart>（此前从未注册，图表静默空白）
app.component('VChart', VChart)
app.mount('#app')
