<script setup lang="ts">
defineProps<{
  code?: string
  language?: string
}>()
</script>

<template>
  <pre class="common-code-block"><code>{{ code }}</code></pre>
</template>

<style scoped>
.common-code-block {
  margin: 0;
  padding: 12px 16px;
  border-radius: var(--radius);
  background: rgb(var(--color-surface-variant-rgb) / 0.5);
  color: rgb(var(--color-text-secondary-rgb));
  font-family: var(--font-mono, 'JetBrains Mono', monospace);
  font-size: 0.8125rem;
  line-height: 1.6;
  overflow: auto;
}
</style>
