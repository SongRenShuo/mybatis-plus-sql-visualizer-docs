<template>
  <div class="bounty-page">
    <!-- 月度预算状态：只有状态文字，不出现任何预算金额；reached 也不阻断提交 -->
    <p
      v-if="budgetMessage"
      class="budget-banner"
      :class="`is-${policy.budgetStatus}`"
      role="status"
    >
      {{ budgetMessage }}
    </p>

    <header class="bounty-hero">
      <p class="ui-eyebrow">{{ t('hero.badge', locale) }}</p>
      <h1 class="hero-title">{{ t('hero.title', locale) }}</h1>
      <p class="hero-sub">{{ t('hero.subtitle', locale) }}</p>
      <p class="hero-note">{{ t('hero.note', locale) }}</p>
      <p v-if="policyReady && !policy.enabled" class="hero-paused" role="status">{{ t('hero.paused', locale) }}</p>

      <div class="hero-actions">
        <UiButton variant="primary" @click="showSubmit = true">{{ t('hero.submit', locale) }}</UiButton>
        <UiButton variant="outline" @click="openLookup()">{{ t('hero.lookup', locale) }}</UiButton>
      </div>

      <BountyStats :stats="stats" :locale="locale" />
    </header>

    <!-- 奖励标准 -->
    <BountyPolicy :policy="policy" :locale="locale" :ready="policyReady" :load-error="policyLoadFailed" />

    <!-- 处理流程看板：四列 = 四个阶段，卡片是该阶段的口径 -->
    <section class="flow-section">
      <h2>{{ t('board.title', locale) }}</h2>
      <p class="section-sub">{{ t('board.subtitle', locale) }}</p>
      <KanbanBoard :columns="flowColumns" :scroll-body="false">
        <template #default="{ column }">
          <KanbanCard
            v-for="card in column.items"
            :key="card.id"
            :item-id="card.id"
            :label="card.title"
            :interactive="false"
          >
            <template #title>
              <span class="kb-card-title">{{ card.title }}</span>
            </template>
            <template #description>
              <span class="kb-card-desc">{{ card.desc }}</span>
            </template>
          </KanbanCard>
        </template>
      </KanbanBoard>
    </section>

    <!-- 奖励发放记录贴图卡墙：直接复用 loadStats() 的 /bounty/stats 响应，无数据时整块隐藏 -->
    <section v-if="publicCases.length" class="flow-section cases-section">
      <h2>{{ t('cases.title', locale) }}</h2>
      <p class="section-sub">{{ t('cases.subtitle', locale) }}</p>
      <ul class="cases-wall" :aria-label="t('cases.aria.wall', locale)">
        <li v-for="item in publicCases" :key="item.postNo" class="case-ticket-item">
          <div
            class="case-ticket"
            :class="[`stamp-${item.paidStatus}`, { 'is-clickable': isValidPostNo(item.postNo) }]"
            :role="isValidPostNo(item.postNo) ? 'button' : undefined"
            :tabindex="isValidPostNo(item.postNo) ? 0 : undefined"
            :aria-label="isValidPostNo(item.postNo) ? t('cases.aria.card', locale, { postNo: item.postNo, title: item.title }) : undefined"
            @click="openCase(item, $event)"
            @keydown.enter.self.prevent="openCase(item)"
            @keydown.space.self.prevent="openCase(item)"
          >
            <span class="ticket-head">
              <span class="ticket-nos">
                <span v-if="item.bountyNo" class="ticket-no ticket-no-bb">{{ item.bountyNo }}</span>
                <span class="ticket-no ticket-no-fr">{{ item.postNo }}</span>
              </span>
              <svg class="ticket-emblem" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
                <path d="M2.5 5.5h11a1 1 0 0 1 1 1v1a1.5 1.5 0 0 0 0 3v1a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-1a1.5 1.5 0 0 0 0-3v-1a1 1 0 0 1 1-1Z" />
                <path d="M8 5.5v5" stroke-dasharray="1.5 1.5" />
              </svg>
            </span>

            <span class="ticket-body">
              <span class="ticket-title">{{ item.title }}</span>
              <span class="ticket-meta">
                <span v-if="item.category" class="ticket-chip">
                  <span class="sr-only">{{ t('cases.aria.category', locale) }}: </span>{{ categoryLabel(item.category, locale) }}
                </span>
                <span v-if="caseStatusLabel(item.status, locale)" class="ticket-chip">
                  <span class="sr-only">{{ t('cases.aria.status', locale) }}: </span>{{ caseStatusLabel(item.status, locale) }}
                </span>
                <span v-if="item.releaseVersion" class="ticket-chip ticket-chip-version">
                  <span class="sr-only">{{ t('cases.aria.version', locale) }}: </span>v{{ item.releaseVersion }}
                </span>
              </span>
            </span>

            <span class="ticket-perforation" aria-hidden="true"></span>

            <span class="ticket-footer" :class="{ 'has-proof': !!item.proofUrl }">
              <span class="ticket-footer-left">
                <!-- 仅渲染后端 /bounty/stats 给出的人工审核脱敏凭证；无 proofUrl 时不渲染任何图框 -->
                <button
                  v-if="item.proofUrl"
                  type="button"
                  class="ticket-proof"
                  :aria-label="t('cases.aria.proof', locale, { postNo: item.postNo })"
                  :title="t('cases.proof.view', locale)"
                  @click.stop.prevent="openProof(item, $event)"
                >
                  <img
                    class="ticket-proof-img"
                    :src="item.proofUrl"
                    :alt="t('cases.proof.alt', locale)"
                    decoding="async"
                  />
                </button>
                <span v-if="item.proofBatch" class="ticket-batch-badge">
                  {{ t('cases.proof.batchBadge', locale, { n: item.proofBatch.itemCount, amount: formatMoney(item.proofBatch.totalAmount) }) }}
                </span>
                <span v-if="item.paidStatus === 'paid' && item.paidMonth" class="ticket-month">
                  {{ t('cases.paidMonth', locale, { month: item.paidMonth }) }}
                </span>
                <span v-else class="ticket-month" aria-hidden="true"></span>
              </span>
              <span class="ticket-footer-right">
                <!-- 仅已发放且金额 > 0 时渲染；其余（含缺字段/无奖励）不出现金额栏、不显示 ¥0.00 -->
                <span v-if="showAmount(item)" class="ticket-amount">
                  <span class="sr-only">{{ t('cases.aria.amount', locale) }}: </span>{{ formatMoney(item.rewardAmount) }}
                </span>
                <span class="ticket-stamp">
                  <svg class="ticket-stamp-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <template v-if="item.paidStatus === 'paid'">
                      <circle cx="8" cy="8" r="6" />
                      <path d="M5.2 8.2 7 10l3.8-4" />
                    </template>
                    <template v-else-if="item.paidStatus === 'no_reward'">
                      <circle cx="8" cy="8" r="6" />
                      <path d="M8 4.8V8l2.2 1.3" />
                    </template>
                    <template v-else>
                      <path d="M2.5 6.5h11M4.5 6.5v6h7v-6M6 6.5V4.5h4v2" />
                    </template>
                  </svg>
                  {{ t(stampKey(item.paidStatus), locale) }}
                </span>
              </span>
            </span>
          </div>
        </li>
      </ul>
    </section>

    <!-- 详情右侧抽屉：与需求池同款，关闭（×/遮罩/Esc）回到票据墙原位，URL 不变 -->
    <FeedbackDetailDrawer
      v-if="selectedPost"
      :post-no="selectedPost"
      :api-base="apiBase"
      :locale="locale"
      @close="selectedPost = null"
      @open-post="selectedPost = $event"
    />

    <!-- 打款凭证大图查看：Esc / 点遮罩关闭，关闭后可键盘回到原缩略图；同批多凭证可左右切换 -->
    <UiModal
      v-if="activeProofUrl"
      :title="t('cases.proof.title', locale)"
      :close-label="t('cases.proof.close', locale)"
      width="760px"
      @close="closeProof"
    >
      <div class="proof-viewer" @click.stop>
        <div class="proof-viewer-stage">
          <button
            v-if="activeProofUrls.length > 1"
            type="button"
            class="proof-viewer-nav"
            :aria-label="t('cases.proof.prev', locale)"
            @click="switchProof(-1)"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12.5 4.5 7 10l5.5 5.5" />
            </svg>
          </button>
          <img
            class="proof-viewer-img"
            :class="{ 'is-switchable': activeProofUrls.length > 1 }"
            :src="activeProofUrl"
            :alt="t('cases.proof.alt', locale)"
            :title="activeProofUrls.length > 1 ? t('cases.proof.next', locale) : undefined"
            @click="activeProofUrls.length > 1 && switchProof(1)"
          />
          <button
            v-if="activeProofUrls.length > 1"
            type="button"
            class="proof-viewer-nav"
            :aria-label="t('cases.proof.next', locale)"
            @click="switchProof(1)"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M7.5 4.5 13 10l-5.5 5.5" />
            </svg>
          </button>
        </div>
        <p v-if="activeProofUrls.length > 1" class="proof-viewer-counter" aria-live="polite">
          {{ t('cases.proof.counter', locale, { current: activeProofIndex + 1, total: activeProofUrls.length }) }}
        </p>
        <p class="proof-viewer-note">{{ t('cases.proof.note', locale) }}</p>
      </div>
    </UiModal>

    <!-- 提交报告弹窗 -->
    <UiModal
      v-if="showSubmit"
      :title="t('form.title', locale)"
      :subtitle="t('form.subtitle', locale)"
      :close-label="t('lookup.close', locale)"
      width="760px"
      @close="showSubmit = false"
    >
      <BountyForm
        :api-base="apiBase"
        :locale="locale"
        :policy="policy"
        :policy-ready="policyReady"
        :budget-status="policy.budgetStatus"
        embedded
        @submitted="onSubmitted"
        @lookup="openLookup()"
      />
    </UiModal>

    <!-- 查询进度弹窗 -->
    <UiModal
      v-if="showLookup"
      :title="t('lookup.title', locale)"
      :subtitle="t('lookup.subtitle', locale)"
      :close-label="t('lookup.close', locale)"
      width="640px"
      @close="closeLookup"
    >
      <BountyLookup
        :api-base="apiBase"
        :locale="locale"
        embedded
        :initial-no="lastNo"
        @open-post="openRelatedPost"
      />
    </UiModal>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData } from 'vitepress'
import BountyStats from './BountyStats.vue'
import BountyPolicy from './BountyPolicy.vue'
import BountyForm from './BountyForm.vue'
import BountyLookup from './BountyLookup.vue'
import FeedbackDetailDrawer from '../feedback/FeedbackDetailDrawer.vue'
import KanbanBoard from '../kanban/KanbanBoard.vue'
import KanbanCard from '../kanban/KanbanCard.vue'
import UiButton from '../ui/UiButton.vue'
import UiModal from '../ui/UiModal.vue'
import { t, type Locale, type MessageKey } from './i18n'
import {
  DEFAULT_POLICY,
  budgetNotice,
  categoryLabel,
  formatMoney,
  normalizePolicy,
  normalizeStats,
  type BountyPolicyData,
  type BountyStatsData,
} from './bountyStatus'

const props = defineProps<{
  apiBase: string
}>()

// 跟随文档站全局中英文切换（与需求池页同一口径）
const { lang } = useData()
const locale = computed<Locale>(() =>
  (lang.value || 'zh-CN').toLowerCase().startsWith('en') ? 'en' : 'zh',
)

// 首屏先用默认策略（enabled=false）兜底；接口就绪后替换
const policy = ref<BountyPolicyData>(fallbackPolicy())
const stats = ref<BountyStatsData | null>(null)
const publicCases = ref<PublicCase[]>([])
const policyLoadFailed = ref(false)
// 策略请求完成前不展示「暂停」，避免首屏先闪一句暂停提示
const policyReady = ref(false)

// 提交 / 查询两个弹窗；lastNo 用于从提交成功卡跳查询时预填编号
const showSubmit = ref(false)
const showLookup = ref(false)
const lastNo = ref('')

function openLookup(no?: string) {
  if (no) lastNo.value = no
  showSubmit.value = false
  showLookup.value = true
}

/** 邮件深链 ?no=BB-xxxx：合法时打开查询弹窗并预填编号，关闭时清理 query */
function readQueryNo(): string | null {
  const q = new URLSearchParams(window.location.search).get('no')
  return q && /^BB-\d{1,4}$/.test(q) ? q : null
}

function closeLookup() {
  showLookup.value = false
  if (new URLSearchParams(window.location.search).has('no')) {
    const url = new URL(window.location.href)
    url.searchParams.delete('no')
    window.history.replaceState(null, '', url)
  }
}

/** 查询弹窗里点关联 FR-xxxx：复用票据墙同款右侧抽屉，URL 保持 /about/bounty */
function openRelatedPost(postNo: string) {
  if (!isValidPostNo(postNo)) return
  wallScrollY = window.scrollY
  selectedPost.value = postNo
}

// 票据详情抽屉：只打开合法 FR 编号，URL 始终保持 /about/bounty，关闭回到票据墙原位
const selectedPost = ref<string | null>(null)
let wallScrollY = 0

function isValidPostNo(postNo: string): boolean {
  return /^FR-\d{1,6}$/.test(postNo)
}

function openCase(item: PublicCase, event?: Event) {
  if (!isValidPostNo(item.postNo)) return
  // 凭证缩略图（含键盘回车/空格触发的 click）优先走大图，不打开抽屉
  if (event && event.target instanceof Element && event.target.closest('.ticket-proof')) return
  wallScrollY = window.scrollY
  selectedPost.value = item.postNo
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && selectedPost.value) {
    // 抽屉盖在查询弹窗之上：Esc 只关抽屉，不连带关掉下层弹窗
    event.preventDefault()
    event.stopImmediatePropagation()
    selectedPost.value = null
  }
  if (activeProofUrls.value.length > 1) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      switchProof(-1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      switchProof(1)
    }
  }
}

watch(selectedPost, (postNo) => {
  if (postNo) {
    document.documentElement.style.overflow = 'hidden'
    return
  }
  // 查询/提交弹窗仍开着时保持滚动锁，只把锁交还给下层弹窗
  document.documentElement.style.overflow =
    showLookup.value || showSubmit.value ? 'hidden' : ''
  // 解除滚动锁后个别浏览器会回顶，显式恢复票据墙滚动位置
  if (Math.abs(window.scrollY - wallScrollY) > 1) {
    window.scrollTo(0, wallScrollY)
  }
})

// 打款凭证大图查看；只展示后端给出的站内相对路径，不拼接任何猜测路径
const activeProofUrls = ref<string[]>([])
const activeProofIndex = ref(0)
const activeProofUrl = computed(() => activeProofUrls.value[activeProofIndex.value] || '')
let proofTrigger: HTMLElement | null = null

function switchProof(delta: number) {
  const total = activeProofUrls.value.length
  if (total <= 1) return
  activeProofIndex.value = (activeProofIndex.value + delta + total) % total
}

function openProof(item: PublicCase, event: Event) {
  if (!item.proofUrl) return
  const urls = item.proofUrls.length ? item.proofUrls : [item.proofUrl]
  proofTrigger = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
  activeProofUrls.value = urls
  // 按后端 id ASC 顺序从第 1 张开始查看
  activeProofIndex.value = 0
}

async function closeProof() {
  activeProofUrls.value = []
  activeProofIndex.value = 0
  const trigger = proofTrigger
  proofTrigger = null
  await nextTick()
  trigger?.focus({ preventScroll: true })
}

// 预算状态文案（normal 为空串）；策略就绪前不显示，避免首屏闪出提示
const budgetMessage = computed(() =>
  policyReady.value ? budgetNotice(policy.value.budgetStatus, locale.value) : '',
)

onMounted(() => {
  loadPolicy()
  loadStats()
  window.addEventListener('keydown', onKeydown)
  const deepNo = readQueryNo()
  if (deepNo) {
    lastNo.value = deepNo
    openLookup()
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.documentElement.style.overflow = ''
})

function fallbackPolicy(): BountyPolicyData {
  return {
    ...DEFAULT_POLICY,
    tiers: DEFAULT_POLICY.tiers.map((tier) => ({ ...tier })),
    validityFactors: { ...DEFAULT_POLICY.validityFactors },
  }
}

async function loadPolicy() {
  try {
    const res = await fetch(`${props.apiBase}/bounty/policy`)
    const data = await res.json()
    if (data.code === 0 && data.data) {
      policy.value = normalizePolicy(data.data)
      policyLoadFailed.value = false
    } else {
      policy.value = fallbackPolicy()
      policyLoadFailed.value = true
    }
  } catch (err) {
    // 接口未就绪时按契约默认值兜底：页面可见，表单因 enabled=false 而禁用
    policy.value = fallbackPolicy()
    policyLoadFailed.value = true
    console.error(err)
  } finally {
    policyReady.value = true
  }
}

type PaidStatus = 'paid' | 'no_reward' | 'none'

interface PublicCase {
  postNo: string
  /** 可选 BB 编号：后端契约未返回时不渲染，仅展示 FR 编号 */
  bountyNo: string
  title: string
  category: string
  status: number
  createdAt: string
  releaseVersion: string
  paidStatus: PaidStatus
  paidMonth: string | null
  /** 发放金额（分，CNY 整数）；仅已发放且 >0 时有值，旧后端/异常按 null 兜底 */
  rewardAmount: number | null
  /** 已人工审核通过的脱敏打款凭证路径；旧后端或缺字段按 null 兜底 */
  proofUrl: string | null
  /** 同批全部已审核凭证 URL（按 id ASC）；非批次等同 proofUrl ? [proofUrl] : [] */
  proofUrls: string[]
  /** 仅合并批次（itemCount >= 2）时输出，totalAmount 单位分；否则 null */
  proofBatch: { totalAmount: number; itemCount: number } | null
}

const PAID_STATUSES: PaidStatus[] = ['paid', 'no_reward', 'none']
const STAMP_KEYS: Record<PaidStatus, MessageKey> = {
  paid: 'cases.stamp.paid',
  no_reward: 'cases.stamp.no_reward',
  none: 'cases.stamp.none',
}
const CASE_STATUS_KEYS: Record<number, MessageKey> = {
  1: 'cases.status.1',
  2: 'cases.status.2',
  5: 'cases.status.5',
  6: 'cases.status.6',
}

function stampKey(status: PaidStatus): MessageKey {
  return STAMP_KEYS[status] || STAMP_KEYS.none
}

/** 需求帖状态按数值取本地化文案，避免英文页混入后端中文 statusLabel */
function caseStatusLabel(status: number, localeValue: Locale): string {
  const key = CASE_STATUS_KEYS[status]
  return key ? t(key, localeValue) : ''
}

/** 仅已发放且金额 > 0 时展示；no_reward / none / null / 0 不渲染金额栏 */
function showAmount(item: PublicCase): boolean {
  return item.paidStatus === 'paid' && item.rewardAmount !== null && item.rewardAmount > 0
}

/** 仅接受后端给出的站内相对路径，拒绝外链与协议相对地址；不拼接任何猜测 URL */
function isSiteRelativeUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.startsWith('/\\')
  )
}

/** 案例归一化：缺 publicCases 按 [] 兜底整块隐藏；缺字段按 none/null/[] 兜底 */
function normalizePublicCases(raw: unknown): PublicCase[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((item) => {
      const row = (item || {}) as Record<string, unknown>
      const paidStatus: PaidStatus = PAID_STATUSES.includes(row.paidStatus as PaidStatus)
        ? (row.paidStatus as PaidStatus)
        : 'none'
      const paidMonth =
        typeof row.paidMonth === 'string' && /^\d{4}-\d{2}$/.test(row.paidMonth)
          ? row.paidMonth
          : null
      const rewardAmount =
        typeof row.rewardAmount === 'number' &&
        Number.isInteger(row.rewardAmount) &&
        row.rewardAmount >= 0
          ? row.rewardAmount
          : null
      const latestProof = isSiteRelativeUrl(row.proofUrl) ? row.proofUrl : null
      const proofUrls = Array.from(
        new Set((Array.isArray(row.proofUrls) ? row.proofUrls : []).filter(isSiteRelativeUrl)),
      )
      const proofUrl = latestProof || proofUrls[0] || null
      const allProofUrls = proofUrls.length ? proofUrls : (proofUrl ? [proofUrl] : [])
      const rawBatch =
        row.proofBatch && typeof row.proofBatch === 'object'
          ? (row.proofBatch as Record<string, unknown>)
          : null
      const proofBatch =
        rawBatch &&
        proofUrl &&
        typeof rawBatch.totalAmount === 'number' &&
        Number.isInteger(rawBatch.totalAmount) &&
        rawBatch.totalAmount > 0 &&
        typeof rawBatch.itemCount === 'number' &&
        Number.isInteger(rawBatch.itemCount) &&
        rawBatch.itemCount >= 2
          ? { totalAmount: rawBatch.totalAmount, itemCount: rawBatch.itemCount }
          : null
      return {
        postNo: typeof row.postNo === 'string' ? row.postNo : '',
        bountyNo: typeof row.bountyNo === 'string' ? row.bountyNo : '',
        title: typeof row.title === 'string' ? row.title : '',
        category: typeof row.category === 'string' ? row.category : '',
        status: Number(row.status) || 0,
        createdAt: typeof row.createdAt === 'string' ? row.createdAt : '',
        releaseVersion: typeof row.releaseVersion === 'string' ? row.releaseVersion : '',
        paidStatus,
        paidMonth,
        rewardAmount,
        proofUrl,
        proofUrls: allProofUrls,
        proofBatch,
      }
    })
    .filter((row) => row.postNo && row.title)
}

async function loadStats() {
  try {
    const res = await fetch(`${props.apiBase}/bounty/stats`)
    const data = await res.json()
    if (data.code === 0 && data.data) {
      stats.value = normalizeStats(data.data)
      publicCases.value = normalizePublicCases(data.data.publicCases)
    }
  } catch (err) {
    // 统计条保持「—」，不影响提交与查询
    console.error(err)
  }
}

// 提交成功：编号记下来（成功卡的「查询进度」会预填），只刷新聚合统计
function onSubmitted(submissionNo: string) {
  lastNo.value = submissionNo
  loadStats()
}

interface FlowCard {
  id: string
  title: string
  desc: string
}

// 四阶段看板：时限、金额、系数全部来自 /bounty/policy，缺省时才用默认值兜底
const flowColumns = computed(() => {
  const localeValue = locale.value
  const hours = policy.value.reviewSlaHours || DEFAULT_POLICY.reviewSlaHours
  const tiers = policy.value.tiers?.length ? policy.value.tiers : DEFAULT_POLICY.tiers
  const low = Math.min(...tiers.map(tier => tier.min))
  const high = Math.max(...tiers.map(tier => tier.max))
  const range = `${formatMoney(low)} – ${formatMoney(high)}`
  const partial = Number(policy.value.validityFactors?.['2'] ?? 0.5)

  const card = (
    id: string,
    title: MessageKey,
    desc: MessageKey,
    params?: Record<string, string | number>
  ): FlowCard => ({
    id,
    title: t(title, localeValue),
    desc: t(desc, localeValue, params),
  })

  return [
    {
      id: 'submit',
      step: '01',
      title: t('board.colSubmit', localeValue),
      color: '#6b7280',
      items: [
        card('s1', 'board.c1t1', 'board.c1d1'),
        card('s2', 'board.c1t2', 'board.c1d2'),
        card('s3', 'board.c1t3', 'board.c1d3'),
      ],
    },
    {
      id: 'review',
      step: '02',
      title: t('board.colReview', localeValue),
      color: '#3b82f6',
      items: [
        card('r1', 'board.c2t1', 'board.c2d1', { h: hours }),
        card('r2', 'board.c2t2', 'board.c2d2'),
        card('r3', 'board.c2t3', 'board.c2d3'),
      ],
    },
    {
      id: 'payout',
      step: '03',
      title: t('board.colPayout', localeValue),
      color: '#f59e0b',
      items: [
        card('p1', 'board.c3t1', 'board.c3d1', { range }),
        card('p2', 'board.c3t2', 'board.c3d2', { f: partial }),
        card('p3', 'board.c3t3', 'board.c3d3'),
      ],
    },
    {
      id: 'close',
      step: '04',
      title: t('board.colClose', localeValue),
      color: '#10b981',
      items: [
        card('c1', 'board.c4t1', 'board.c4d1'),
        card('c2', 'board.c4t2', 'board.c4d2'),
        card('c3', 'board.c4t3', 'board.c4d3'),
      ],
    },
  ]
})
</script>

<style scoped>
.bounty-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem 24px 3rem;
}

/* VitePress 只在 ≥960 给 .VPPage 加 64px 顶部偏移；更窄时导航 fixed，
   内容从 0 开始会被顶栏压住（眉标看不见），这里补出导航高度 */
@media (max-width: 959px) {
  .bounty-page {
    padding-top: calc(var(--vp-nav-height) + 20px);
  }
}

/* 预算状态横幅：只承载状态文字，不渲染任何金额 */
.budget-banner {
  max-width: 760px;
  margin: 0 auto;
  padding: 10px 14px;
  border: 1px solid #f59e0b;
  border-radius: var(--ui-radius-field);
  background: color-mix(in srgb, #f59e0b 10%, var(--ui-surface));
  color: #b45309;
  font-size: 13px;
  line-height: 1.6;
  text-align: center;
}

.budget-banner.is-reached {
  border-color: #ef4444;
  background: color-mix(in srgb, #ef4444 10%, var(--ui-surface));
  color: #b91c1c;
}

.bounty-hero {
  padding: 2.25rem 0 0.5rem;
  text-align: center;
}

.hero-title {
  margin: 12px 0 0.75rem;
  border: none;
  padding: 0;
  font-size: clamp(2rem, 5vw, 2.75rem);
  line-height: 1.15;
  letter-spacing: -0.025em;
  color: var(--ui-fg);
}

.hero-sub {
  max-width: 640px;
  margin: 0 auto 0.5rem;
  color: var(--ui-fg-soft);
  font-size: 15px;
  line-height: 1.75;
}

.hero-note {
  margin: 0 auto;
  color: var(--ui-fg-muted);
  font-size: 12px;
}

.hero-paused {
  max-width: 680px;
  margin: 14px auto 0;
  padding: 10px 14px;
  border: 1px solid #f59e0b;
  border-radius: var(--ui-radius-field);
  background: color-mix(in srgb, #f59e0b 10%, var(--ui-surface));
  color: #b45309;
  font-size: 13px;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 20px;
}

.flow-section {
  max-width: 1100px;
  margin: 0 auto;
  padding: 3.5rem 0 0;
}

.flow-section h2 {
  margin: 0 0 0.5rem;
  border: none;
  padding: 0;
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  text-align: center;
  color: var(--ui-fg);
}

.section-sub {
  max-width: 680px;
  margin: 0 auto 1.75rem;
  text-align: center;
  font-size: 13px;
  line-height: 1.7;
  color: var(--ui-fg-muted);
}

/* 奖励发放记录贴图卡墙：纯 CSS/SVG 自绘票据，仅展示已发放金额，不承载收款方式/单号 */
.cases-section {
  padding-top: 3.5rem;
}

.cases-wall {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.case-ticket-item {
  min-width: 0;
  display: flex;
}

.case-ticket {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  border: 1px solid var(--ui-border);
  border-radius: 14px;
  background: var(--ui-surface);
  box-shadow: var(--ui-shadow-sm);
  color: var(--ui-fg);
  text-align: left;
  font: inherit;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}

.case-ticket.is-clickable {
  cursor: pointer;
}

.case-ticket.is-clickable:hover {
  border-color: var(--ui-accent);
  box-shadow: var(--ui-shadow-md);
  transform: translateY(-2px);
}

.case-ticket:focus-visible {
  outline: 2px solid var(--ui-accent);
  outline-offset: 3px;
  border-color: var(--ui-accent);
}

/* 顶部编号条：等宽编号 + 票根小图标，虚线过渡到主体 */
.ticket-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 40px;
  padding: 9px 14px;
  border-bottom: 1px dashed var(--ui-border-strong);
  border-radius: 13px 13px 0 0;
  background:
    repeating-linear-gradient(
      -45deg,
      color-mix(in srgb, var(--ui-fg) 3%, transparent) 0 4px,
      transparent 4px 9px
    ),
    var(--ui-surface-muted);
}

.ticket-nos {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 10px;
  min-width: 0;
}

.ticket-no {
  font-family: var(--vp-font-family-mono, monospace);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.ticket-no-bb {
  color: var(--ui-accent);
}

.ticket-no-fr {
  color: var(--ui-fg-soft);
}

.ticket-emblem {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: var(--ui-fg-muted);
}

.ticket-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  padding: 14px 16px 12px;
}

.ticket-title {
  font-size: 13.5px;
  font-weight: 650;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.ticket-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ticket-chip {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  padding: 2px 8px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-pill);
  background: var(--ui-surface-muted);
  color: var(--ui-fg-muted);
  font-size: 10.5px;
  line-height: 1.5;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ticket-chip-version {
  font-family: var(--vp-font-family-mono, monospace);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* 撕票虚线与两侧半圆缺口：用页面底色抠出，深浅色自动跟随 */
.ticket-perforation {
  position: relative;
  margin: 0 14px;
  border-top: 1px dashed var(--ui-border-strong);
}

.ticket-perforation::before,
.ticket-perforation::after {
  content: '';
  position: absolute;
  top: -7px;
  width: 12px;
  height: 12px;
  border: 1px solid var(--ui-border);
  border-radius: 50%;
  background: var(--vp-c-bg);
}

.ticket-perforation::before {
  left: -20px;
}

.ticket-perforation::after {
  right: -20px;
}

.ticket-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  min-height: 56px;
  padding: 10px 16px 14px;
  box-sizing: border-box;
}

.ticket-footer.has-proof {
  align-items: center;
}

.ticket-footer-left {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 10px;
  min-width: 0;
}

/* 合并批次轻量角标：仅 proofBatch 存在时展示，跟随 --ui-* token，不遮挡印章/金额/标题 */
.ticket-batch-badge {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--ui-accent) 35%, var(--ui-border));
  border-radius: var(--ui-radius-pill);
  background: var(--ui-accent-soft);
  color: var(--ui-accent);
  font-size: 10px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ticket-footer.has-proof .ticket-batch-badge {
  align-self: center;
}

.ticket-footer.has-proof .ticket-footer-left {
  align-items: center;
}

.ticket-footer-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-width: 0;
}

/* 独立等宽金额栏：清晰但不过分抢眼，底色/描边/文字全跟随深浅色 token */
.ticket-amount {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-pill);
  background: var(--ui-surface-muted);
  color: var(--ui-fg);
  font-family: var(--vp-font-family-mono, monospace);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
  white-space: nowrap;
}

/* 票据贴花式脱敏凭证缩略图：64×96 竖版小票，细描边 + 轻投影像贴在票据上 */
.ticket-proof {
  display: block;
  width: 64px;
  height: 96px;
  flex: 0 0 64px;
  padding: 0;
  border: 1px solid var(--ui-border-strong);
  border-radius: 4px;
  background: var(--ui-surface-muted);
  box-shadow: 0 2px 6px color-mix(in srgb, var(--ui-fg) 14%, transparent);
  overflow: hidden;
  cursor: zoom-in;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.ticket-proof:hover {
  border-color: var(--ui-accent);
  box-shadow: 0 4px 10px color-mix(in srgb, var(--ui-fg) 18%, transparent);
}

.ticket-proof:focus-visible {
  outline: 2px solid var(--ui-accent);
  outline-offset: 3px;
  border-color: var(--ui-accent);
}

.ticket-proof-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 打款凭证大图：不裁剪、不放大超出视口，深浅色跟随 --ui-* */
.proof-viewer {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-width: 0;
}

.proof-viewer-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-width: 0;
}

.proof-viewer-nav {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  padding: 0;
  border: 1px solid var(--ui-border-strong);
  border-radius: 50%;
  background: var(--ui-surface-muted);
  color: var(--ui-fg);
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease;
}

.proof-viewer-nav:hover {
  border-color: var(--ui-accent);
  background: var(--ui-accent-soft);
  color: var(--ui-accent);
}

.proof-viewer-nav:focus-visible {
  outline: 2px solid var(--ui-accent);
  outline-offset: 2px;
}

.proof-viewer-nav svg {
  width: 18px;
  height: 18px;
}

.proof-viewer-img {
  display: block;
  min-width: 0;
  max-width: min(90vw, 720px, 100%);
  max-height: 85vh;
  width: auto;
  height: auto;
  object-fit: contain;
  border: 1px solid var(--ui-border);
  border-radius: 6px;
  background: var(--ui-surface-muted);
  box-shadow: var(--ui-shadow-md);
}

.proof-viewer-img.is-switchable {
  cursor: pointer;
}

.proof-viewer-counter {
  margin: 0;
  font-family: var(--vp-font-family-mono, monospace);
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
  color: var(--ui-fg-soft);
}

.proof-viewer-note {
  margin: 0;
  text-align: center;
  font-size: 12px;
  line-height: 1.6;
  color: var(--ui-fg-muted);
}

.ticket-month {
  font-family: var(--vp-font-family-mono, monospace);
  font-size: 11px;
  color: var(--ui-fg-muted);
  padding-bottom: 3px;
  white-space: nowrap;
}

.ticket-footer.has-proof .ticket-month {
  padding-bottom: 0;
}

/* 斜盖式印章：绿 = 已发放 / 橙 = 已通过·本轮无奖励 / 中性 = 已公开 */
.ticket-stamp {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 4px 9px;
  border: 1.5px solid var(--stamp-color);
  border-radius: 6px;
  background: var(--stamp-bg);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--stamp-color) 35%, transparent);
  color: var(--stamp-color);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.01em;
  white-space: nowrap;
  transform: rotate(-3deg);
}

.ticket-stamp-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.stamp-paid {
  --stamp-color: #047857;
  --stamp-bg: color-mix(in srgb, #10b981 12%, var(--ui-surface));
}

.stamp-no_reward {
  --stamp-color: #b45309;
  --stamp-bg: color-mix(in srgb, #f59e0b 12%, var(--ui-surface));
}

.stamp-none {
  --stamp-color: var(--ui-fg-muted);
  --stamp-bg: var(--ui-surface-muted);
}

.dark .stamp-paid {
  --stamp-color: #6ee7b7;
}

.dark .stamp-no_reward {
  --stamp-color: #fcd34d;
}

@media (max-width: 1023px) {
  .cases-wall {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .cases-wall {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .case-ticket,
  .ticket-proof,
  .proof-viewer-nav {
    transition: none;
  }

  .case-ticket.is-clickable:hover {
    transform: none;
  }
}

@media (max-width: 767px) {
  .bounty-page {
    padding: calc(var(--vp-nav-height) + 14px) 16px 2.5rem;
  }

  .hero-actions {
    flex-direction: column;
  }

  .hero-actions > * {
    width: 100%;
  }
}
</style>
