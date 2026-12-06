<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import AppIcon from '@/components/common/AppIcon.vue'
import TrustBadge from '@/components/common/TrustBadge.vue'
import { TRUST_STATUS_META, a11ySummary, formatVerifiedBy } from '@/config/trust'
import type { TrustRecord } from '@/types/trust'
import { track } from '@/composables/useTelemetry'
import { GITHUB_REPO_BASE, isGithubRepoConfigured } from '@/config/siteLinks'

const props = defineProps<{ record: TrustRecord }>()
const meta = computed(() => TRUST_STATUS_META[props.record.runtimeStatus])

const reportState = ref<'idle' | 'copied' | 'failed'>('idle')
let reportTimer: number | null = null

function reportBody(): string {
  return [
    '### 示例失效报告',
    '',
    `- 库：${props.record.library}`,
    `- 示例：${props.record.id}`,
    `- 标题：${props.record.title}`,
    `- 页面：${typeof location !== 'undefined' ? location.href : ''}`,
    `- 审计状态：${props.record.runtimeStatus}`,
    `- 审计说明：${props.record.notes ?? '无'}`,
    '',
    '### 实际现象',
    '',
    '（请补充截图、浏览器版本与控制台报错）',
  ].join('\n')
}

/**
 * 仓库未配置时不伪造 GitHub 链接：先复制一份可直接粘贴的诊断文本。
 * 配置后直接打开 issue 新建页，减少“发现了但不知道去哪说”的流失。
 */
async function reportBroken() {
  track('feedback_broken', {
    id: props.record.id,
    library: props.record.library,
    reason: props.record.notes ?? '',
    ok: false,
  })
  if (isGithubRepoConfigured) {
    const title = encodeURIComponent(`[失效] ${props.record.library}/${props.record.id}`)
    const body = encodeURIComponent(reportBody())
    window.open(`${GITHUB_REPO_BASE}/issues/new?title=${title}&body=${body}`, '_blank', 'noopener')
    return
  }
  try {
    await navigator.clipboard.writeText(reportBody())
    reportState.value = 'copied'
  } catch {
    reportState.value = 'failed'
  }
  if (reportTimer) window.clearTimeout(reportTimer)
  reportTimer = window.setTimeout(() => {
    reportState.value = 'idle'
    reportTimer = null
  }, 2400)
}

onBeforeUnmount(() => {
  if (reportTimer) window.clearTimeout(reportTimer)
})
</script>

<template>
  <section class="trust-panel" :class="`trust-panel--${meta.tone}`" aria-label="可信信息">
    <header class="trust-panel__head">
      <div class="trust-panel__heading">
        <span class="trust-panel__eyebrow">TRUST</span>
        <h2 class="trust-panel__title">可信信息</h2>
      </div>
      <TrustBadge :record="record" size="md" />
    </header>

    <dl class="trust-panel__grid">
      <div class="trust-panel__item">
        <dt>运行时</dt>
        <dd>{{ meta.description }}</dd>
      </div>
      <div class="trust-panel__item">
        <dt>验证方式</dt>
        <dd>{{ formatVerifiedBy(record.verifiedBy) }} · {{ record.verifiedAt }}</dd>
      </div>
      <div class="trust-panel__item">
        <dt>库版本</dt>
        <dd>{{ record.libVersion }}</dd>
      </div>
      <div class="trust-panel__item">
        <dt>许可</dt>
        <dd>{{ record.license }}</dd>
      </div>
    </dl>

    <p v-if="record.notes" class="trust-panel__notes">{{ record.notes }}</p>

    <div class="trust-panel__foot">
      <span class="trust-panel__a11y">
        <AppIcon icon="ms:science" :size="13" />
        无障碍：{{ a11ySummary(record) }}
      </span>
      <div class="trust-panel__actions">
        <button type="button" class="trust-panel__report" @click="reportBroken">
          <AppIcon icon="ms:report" :size="12" />
          {{ reportState === 'copied' ? '诊断已复制' : reportState === 'failed' ? '复制失败' : '报告失效' }}
        </button>
        <a
          v-if="record.sourceUrl"
          class="trust-panel__source"
          :href="record.sourceUrl"
          target="_blank"
          rel="noopener noreferrer"
        >
          上游来源
          <AppIcon icon="ms:link" :size="12" />
        </a>
      </div>
    </div>

    <p class="trust-panel__disclaimer">
      自动验证只覆盖页面打开、图形节点渲染与运行时错误，不代表视觉设计、数据口径或业务合规已通过评审。
    </p>
  </section>
</template>

<style scoped>
.trust-panel {
  margin: 0 0 20px;
  padding: 14px 16px 12px;
  border: 1px solid rgb(var(--color-text-rgb) / 0.1);
  border-left: 2px solid rgb(var(--color-text-rgb) / 0.18);
  border-radius: var(--radius-md);
  background: rgb(var(--color-surface-rgb) / 0.66);
}

.trust-panel--success {
  border-left-color: rgb(var(--color-success-rgb) / 0.7);
}

.trust-panel--warning {
  border-left-color: rgb(var(--color-warning-rgb) / 0.75);
}

.trust-panel--error {
  border-left-color: rgb(var(--color-error-rgb) / 0.75);
}

.trust-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.trust-panel__heading {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.trust-panel__eyebrow {
  font-family: var(--font-mono);
  font-size: 0.6rem;
  letter-spacing: 0.14em;
  color: rgb(var(--color-text-secondary-rgb) / 0.65);
}

.trust-panel__title {
  margin: 0;
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: rgb(var(--color-text-rgb));
}

.trust-panel__grid {
  display: grid;
  grid-template-columns: 1.5fr 1fr 0.7fr 0.7fr;
  gap: 12px 18px;
  margin: 12px 0 0;
}

.trust-panel__item {
  min-width: 0;
}

.trust-panel__item dt {
  margin-bottom: 3px;
  font-family: var(--font-mono);
  font-size: 0.58rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgb(var(--color-text-secondary-rgb) / 0.62);
}

.trust-panel__item dd {
  margin: 0;
  font-size: 0.72rem;
  line-height: 1.45;
  color: rgb(var(--color-text-rgb) / 0.86);
}

.trust-panel__notes {
  margin: 10px 0 0;
  padding: 7px 10px;
  border-radius: 6px;
  background: rgb(var(--color-text-rgb) / 0.04);
  font-size: 0.7rem;
  line-height: 1.5;
  color: rgb(var(--color-text-rgb) / 0.72);
}

.trust-panel__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin-top: 10px;
}

.trust-panel__a11y {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.66rem;
  color: rgb(var(--color-text-secondary-rgb));
}

.trust-panel__actions {
  display: inline-flex;
  align-items: center;
  gap: 12px;
}

.trust-panel__report {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 0;
  border: 0;
  background: transparent;
  color: rgb(var(--color-text-secondary-rgb));
  font-family: var(--font-mono);
  font-size: 0.62rem;
  letter-spacing: 0.04em;
  cursor: pointer;
}

.trust-panel__report:hover {
  color: rgb(var(--color-error-rgb));
}

.trust-panel__source {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-family: var(--font-mono);
  font-size: 0.62rem;
  letter-spacing: 0.04em;
  color: rgb(var(--color-text-secondary-rgb));
  text-decoration: none;
}

.trust-panel__source:hover {
  color: rgb(var(--color-primary-rgb));
}

.trust-panel__disclaimer {
  margin: 8px 0 0;
  font-size: 0.6rem;
  line-height: 1.5;
  color: rgb(var(--color-text-secondary-rgb) / 0.7);
}

@media (max-width: 760px) {
  .trust-panel__grid {
    grid-template-columns: 1fr 1fr;
    gap: 10px 14px;
  }
}

@media (max-width: 420px) {
  .trust-panel {
    padding: 12px 12px 10px;
  }

  .trust-panel__grid {
    grid-template-columns: 1fr;
    gap: 8px;
  }
}
</style>
