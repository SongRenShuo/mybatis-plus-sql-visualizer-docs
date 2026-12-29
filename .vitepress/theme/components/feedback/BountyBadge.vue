<template>
  <a
    v-if="hasBounty"
    class="fb-bounty-badge"
    :href="href"
    :title="t('bountyBadgeTitle', locale, { no: bountyNo || '' })"
    @click.stop.prevent="go"
  >
    <FbIcon name="bug" :size="12" />
    <span>{{ t('bountyBadge', locale) }}</span>
    <span v-if="bountyNo" class="fb-bounty-no">{{ bountyNo }}</span>
  </a>
</template>

<script setup lang="ts">
/**
 * 需求池「Bug 悬赏」微标：仅后端白名单给出 hasBounty=true 时渲染，
 * 旧后端缺字段按 hasBounty=false / bountyNo=null 兜底，不显示也不报错。
 * 嵌在可点击卡片/抽屉里时 @click.stop.prevent 阻止冒泡，跳转只由这里发起。
 */
import { computed } from 'vue'
import FbIcon from './FbIcon.vue'
import { t, type Locale } from './i18n'

const props = defineProps<{
  hasBounty?: boolean | null
  bountyNo?: string | null
  locale: Locale
}>()

const no = computed(() =>
  typeof props.bountyNo === 'string' && props.bountyNo.trim() ? props.bountyNo.trim() : null
)

const href = computed(() => {
  const prefix = props.locale === 'en' ? '/en' : ''
  return no.value
    ? `${prefix}/about/bounty?no=${encodeURIComponent(no.value)}`
    : `${prefix}/about/bounty`
})

function go() {
  if (typeof window === 'undefined') return
  window.location.assign(href.value)
}
</script>

<style scoped>
.fb-bounty-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  max-width: 100%;
  padding: 0 8px;
  border: 1px solid color-mix(in srgb, #f59e0b 46%, var(--ui-border));
  border-radius: var(--ui-radius-pill);
  background: color-mix(in srgb, #f59e0b 10%, var(--ui-surface));
  font-size: 11px;
  line-height: 1;
  color: var(--ui-fg);
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}

.fb-bounty-badge:hover {
  border-color: var(--ui-accent);
  background: var(--ui-accent-soft);
  color: var(--ui-accent);
}

.fb-bounty-badge:focus-visible {
  outline: none;
  border-color: var(--ui-accent);
  box-shadow: 0 0 0 2px var(--ui-ring);
}

.fb-bounty-no {
  font-family: var(--vp-font-family-mono, monospace);
  font-variant-numeric: tabular-nums;
  color: var(--ui-accent);
}
</style>
