<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppHeader from '@/components/layout/AppHeader.vue'

const route = useRoute()
const router = useRouter()
const hideHeader = computed(() => !!route.meta.hideHeader)

// 动态收集所有标记了 meta.keepAliveComponent 的路由，作为 KeepAlive 的 include 列表
const keepAliveInclude = computed<string[]>(() =>
  router
    .getRoutes()
    .filter((r) => typeof r.meta.keepAliveComponent === 'string')
    .map((r) => r.meta.keepAliveComponent as string)
)
</script>

<template>
  <div id="app-root">
    <AppHeader v-if="!hideHeader" />
    <main class="app-main" :class="{ 'app-main--no-header': hideHeader }">
      <RouterView v-slot="{ Component }">
        <KeepAlive :include="keepAliveInclude">
          <component :is="Component" />
        </KeepAlive>
      </RouterView>
    </main>
  </div>
</template>

<style scoped>
.app-main {
  padding-top: var(--header-height);
  min-height: calc(100vh - var(--header-height));
}

.app-main--no-header {
  padding-top: 0;
  min-height: 100vh;
}
</style>
