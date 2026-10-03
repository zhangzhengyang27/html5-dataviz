import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { VChart } from './utils/v-chart'
import 'material-symbols/outlined.css'
// AppButton / AppInput 使用的 element-plus 组件样式（组件本体在 SFC 内显式引入）
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/input/style/css'
import './assets/main.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)
// 各大屏与示例沙箱模板里的 <v-chart>（此前从未注册，图表静默空白）
app.component('VChart', VChart)
app.mount('#app')
