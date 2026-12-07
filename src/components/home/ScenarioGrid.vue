<script setup lang="ts">
/**
 * 首页“按场景找”：第一次访问的用户不必先理解 5 个库，
 * 直接按任务进入 5 个集合。数据单一真源在 src/data/collections.ts。
 */
import { computed } from 'vue'
import AppIcon from '@/components/common/AppIcon.vue'
import { COLLECTIONS } from '@/data/collections'

const totalItems = computed(() =>
  COLLECTIONS.reduce((sum, collection) => sum + collection.items.length, 0)
)
</script>

<template>
  <section id="scenarios" class="scenario-section" aria-labelledby="scenario-title">
    <div class="scenario-head">
      <div>
        <p class="scenario-eyebrow">Start by task · 按任务进入</p>
        <h2 id="scenario-title" class="scenario-title">按场景找</h2>
        <p class="scenario-desc">
          先选“我要做什么”，再在集合里挑一个能跑的起点；不用先判断该去哪个图表库。
        </p>
      </div>
      <p class="scenario-count">
        {{ COLLECTIONS.length }} 个集合 · {{ totalItems }} 个条目
      </p>
    </div>

    <div class="scenario-grid">
      <RouterLink
        v-for="(collection, index) in COLLECTIONS"
        :key="collection.id"
        :to="`/collections/${collection.id}`"
        class="scenario-card"
      >
        <div class="scenario-card__media">
          <img
            :src="collection.cover"
            :alt="`${collection.title} 集合封面`"
            loading="lazy"
            decoding="async"
          />
          <span class="scenario-card__index">{{ String(index + 1).padStart(2, '0') }}</span>
          <span class="scenario-card__count">{{ collection.items.length }} 项</span>
        </div>
        <div class="scenario-card__body">
          <h3 class="scenario-card__title">{{ collection.title }}</h3>
          <p class="scenario-card__desc">{{ collection.description }}</p>
          <div class="scenario-card__meta">
            <span>{{ collection.audience }}</span>
            <AppIcon icon="ms:arrow_forward" :size="16" class="scenario-card__arrow" />
          </div>
        </div>
      </RouterLink>
    </div>
  </section>
</template>

<style scoped>
.scenario-section {
  margin-bottom: 56px;
  padding-bottom: 48px;
  border-bottom: 1px solid rgb(var(--color-text-rgb) / 0.08);
}

.scenario-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  margin-bottom: 22px;
}

.scenario-eyebrow {
  margin: 0 0 8px;
  font-family: var(--font-mono);
  font-size: 0.62rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgb(var(--color-primary-rgb) / 0.8);
}

.scenario-title {
  margin: 0 0 8px;
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 500;
  letter-spacing: -0.01em;
}

.scenario-desc {
  max-width: 620px;
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.6;
  color: rgb(var(--color-text-secondary-rgb));
}

.scenario-count {
  flex-shrink: 0;
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.64rem;
  letter-spacing: 0.02em;
  color: rgb(var(--color-text-secondary-rgb) / 0.8);
}

.scenario-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.scenario-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgb(var(--color-text-rgb) / 0.1);
  border-radius: 12px;
  background: rgb(var(--color-surface-rgb) / 0.42);
  color: inherit;
  text-decoration: none;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.scenario-card:hover {
  border-color: rgb(var(--color-primary-rgb) / 0.35);
  background: rgb(var(--color-surface-rgb));
  box-shadow: 0 10px 26px rgb(var(--color-text-rgb) / 0.07);
  transform: translateY(-2px);
}

.scenario-card__media {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: rgb(var(--color-surface-container-rgb));
}

.scenario-card__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.92);
  transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}

.scenario-card:hover .scenario-card__media img {
  transform: scale(1.025);
}

.scenario-card__index,
.scenario-card__count {
  position: absolute;
  top: 10px;
  padding: 3px 6px;
  border-radius: 4px;
  background: rgb(16 14 12 / 0.55);
  color: rgb(255 255 255 / 0.9);
  font-family: var(--font-mono);
  font-size: 0.6rem;
  letter-spacing: 0.06em;
  backdrop-filter: blur(6px);
}

.scenario-card__index {
  left: 10px;
}

.scenario-card__count {
  right: 10px;
}

.scenario-card__body {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 15px 16px 14px;
}

.scenario-card__title {
  margin: 0 0 6px;
  font-family: var(--font-heading);
  font-size: 1.05rem;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.scenario-card__desc {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin: 0 0 14px;
  font-size: 0.8rem;
  line-height: 1.55;
  color: rgb(var(--color-text-secondary-rgb));
}

.scenario-card__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid rgb(var(--color-text-rgb) / 0.07);
  font-family: var(--font-mono);
  font-size: 0.62rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.8);
}

.scenario-card__arrow {
  color: rgb(var(--color-text-secondary-rgb) / 0.45);
  transition:
    color 0.2s ease,
    transform 0.2s ease;
}

.scenario-card:hover .scenario-card__arrow {
  color: rgb(var(--color-primary-rgb));
  transform: translateX(2px);
}

@media (max-width: 1024px) {
  .scenario-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .scenario-head {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .scenario-grid {
    grid-template-columns: 1fr;
  }

  .scenario-section {
    margin-bottom: 40px;
    padding-bottom: 36px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .scenario-card,
  .scenario-card__media img,
  .scenario-card__arrow {
    transition: none;
  }
}
</style>
