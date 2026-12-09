<template>
  <div
    class="scene-hud"
    :class="{ compact }"
  >
    <div class="scene-hud-top">
      <span class="scene-hud-kicker">{{ kicker }}</span>
      <span
        v-if="badge"
        class="scene-hud-badge"
      >{{ badge }}</span>
    </div>
    <div class="scene-hud-title">{{ title }}</div>
    <div
      v-if="stats?.length"
      class="scene-hud-stats"
    >
      <div
        v-for="item in stats"
        :key="item.label"
        class="scene-hud-stat"
      >
        <span>{{ item.label }}</span>
        <b>{{ item.value }}</b>
      </div>
    </div>
    <div
      v-if="note"
      class="scene-hud-note"
    >
      {{ note }}
    </div>
    <slot />
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    kicker: string
    title: string
    note?: string
    badge?: string
    compact?: boolean
    stats?: Array<{ label: string; value: string | number }>
  }>(),
  {
    note: '',
    badge: '',
    compact: false,
    stats: () => [],
  }
)
</script>

<style scoped>
.scene-hud {
  position: absolute;
  top: 64px;
  left: 12px;
  z-index: 4;
  width: 224px;
  padding: 10px 12px 11px;
  color: #dbeafe;
  background: rgba(8, 15, 28, 0.72);
  border: 1px solid rgba(96, 165, 250, 0.24);
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(14px);
  pointer-events: none;
  font-family: 'SFMono-Regular', Menlo, Consolas, monospace;
}

.scene-hud.compact {
  width: 198px;
  padding: 9px 11px 10px;
}

.scene-hud-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.scene-hud-kicker {
  color: #7dd3fc;
  font-size: 9px;
  letter-spacing: 0.16em;
}

.scene-hud-badge {
  padding: 2px 6px;
  color: #a5f3fc;
  font-size: 8px;
  letter-spacing: 0.08em;
  background: rgba(8, 145, 178, 0.14);
  border: 1px solid rgba(34, 211, 238, 0.22);
  border-radius: 999px;
}

.scene-hud-title {
  margin-top: 3px;
  color: #f8fafc;
  font-size: 18px;
  line-height: 1.2;
}

.scene-hud-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 7px 16px;
  margin-top: 8px;
}

.scene-hud-stat {
  display: flex;
  align-items: baseline;
  gap: 4px;
  color: #94a3b8;
  font-size: 9px;
}

.scene-hud-stat b {
  color: #e2e8f0;
  font-size: 12px;
  font-weight: 500;
}

.scene-hud-note {
  margin-top: 8px;
  padding-top: 7px;
  border-top: 1px solid rgba(148, 163, 184, 0.14);
  color: #64748b;
  font-size: 9px;
  line-height: 1.45;
}

@media (max-width: 720px) {
  .scene-hud {
    display: none;
  }
}
</style>
