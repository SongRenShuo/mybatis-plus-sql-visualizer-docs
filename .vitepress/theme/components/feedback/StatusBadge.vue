<template>
  <span class="status-badge" :style="{ backgroundColor: color + '20', color: color, borderColor: color + '40' }">
    {{ label }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { statusGroup } from './status'
import { t, type Locale } from './i18n'

const props = defineProps<{
  status: number
  locale?: Locale
}>()

const locale = props.locale || 'zh'
// 库内已收敛为四态（1/2/5/6，值即分组），此处按值取四组标签与配色
const group = computed(() => statusGroup(props.status))
const label = computed(() => t(group.value.key, locale))
const color = computed(() => group.value.color)
</script>

<style scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  border: 1px solid;
  white-space: nowrap;
}
</style>
