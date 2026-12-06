/**
 * 前端功能开关。
 *
 * 只放“可安全回退”的 UI 能力，不承载业务规则；默认值即当前发布行为。
 * P0-2 工具条出问题时，把 EXAMPLE_TOOLBAR_ENABLED 改为 false 即可让
 * 详情页回到改造前的纯预览形态，不需要回滚数据或路由。
 */
export const EXAMPLE_TOOLBAR_ENABLED = true
