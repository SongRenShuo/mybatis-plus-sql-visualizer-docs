<template>
  <div class="feedback-pool">
    <!-- 页头：眉标 + 标题 + 副文案 + 主操作 -->
    <header class="pool-head">
      <div class="pool-heading">
        <p class="ui-eyebrow">{{ t('poolEyebrow', locale) }}</p>
        <h2 class="pool-title">{{ t('title', locale) }}</h2>
        <p class="pool-sub">{{ t('subtitle', locale) }}</p>
      </div>
      <div class="pool-head-actions">
        <UiButton variant="outline" :disabled="loading" @click="loadData">
          <span class="refresh-icon" :class="{ spinning: loading }" aria-hidden="true">↻</span>
          {{ t('refresh', locale) }}
        </UiButton>
        <UiButton variant="primary" @click="showForm = true">
          <span class="btn-plus" aria-hidden="true">+</span>
          {{ t('submitNew', locale) }}
        </UiButton>
      </div>
    </header>

    <!-- 统计条：总数与总票数来自 stats，处理中/已完成来自 statusStats -->
    <div class="pool-stats">
      <UiStat :value="stats.totalPosts" :label="t('statTotal', locale)" />
      <UiStat :value="stats.totalVotes" :label="t('statVotes', locale)" />
      <UiStat :value="groupCount(1)" :label="t('statusGroup.inProgress', locale)" dot="#3b82f6" />
      <UiStat :value="groupCount(2)" :label="t('statusGroup.done', locale)" dot="#10b981" />
    </div>

    <!-- 列表视图 -->
    <div v-if="view === 'list'" class="list-view">
      <div class="list-filters">
        <!-- 视图切换并进筛选行：少占一行工具栏，首屏把高度让给内容 -->
        <UiTabs v-model="view" :items="viewTabs" :aria-label="t('viewLabel', locale)" />
        <span class="list-filter-sep" aria-hidden="true" />
        <span class="filter-item">
          <span class="filter-label">{{ t('filterStatus', locale) }}</span>
          <FilterSelect v-model="filterStatus" :options="statusOptions" />
        </span>
        <span class="filter-item">
          <span class="filter-label">{{ t('filterType', locale) }}</span>
          <FilterSelect v-model="filterType" :options="typeOptions" />
        </span>
        <span class="filter-item">
          <span class="filter-label">{{ t('filterSort', locale) }}</span>
          <FilterSelect v-model="sortBy" :options="sortOptions" />
        </span>
        <UiInput
          v-model="searchKeyword"
          :placeholder="t('search', locale)"
          :aria-label="t('boardSearchLabel', locale)"
          size="sm"
          class="list-search"
          @enter="applySearch"
        />
      </div>

      <div v-if="loading" class="pool-empty">{{ t('loading', locale) }}</div>
      <div v-else-if="!filteredPosts.length" class="pool-empty">{{ t('empty', locale) }}</div>
      <div v-else class="post-list">
        <article
          v-for="post in filteredPosts"
          :key="post.postNo"
          class="post-row"
          role="button"
          tabindex="0"
          :aria-label="post.title"
          @click="selectPost(post.postNo)"
          @keydown.enter.prevent="selectPost(post.postNo)"
        >
          <div class="post-vote">
            <VoteButton
              :post-no="post.postNo"
              :count="post.voteCount"
              :has-voted="post.hasVoted"
              :api-base="apiBase"
              @update="(c, v) => onVoteUpdate(post.postNo, c, v)"
            />
          </div>
          <div class="post-body">
            <div class="post-head">
              <h3 class="post-title">
                <span v-if="post.isPinned" class="post-pin" :title="t('pinned', locale)"><FbIcon name="pin" :size="13" /></span>{{ post.title }}
              </h3>
              <span class="post-status-line">
                <StatusBadge :status="post.status" :locale="locale" />
                <BountyBadge :has-bounty="post.hasBounty" :bounty-no="post.bountyNo" :locale="locale" />
                <!-- 发布版本号（管理员维护的 release_version）：仅已完成且有值时展示 -->
                <span v-if="post.status === 5 && post.releaseVersion" class="post-release-tag">{{ t('releasedIn', locale, { n: post.releaseVersion }) }}</span>
                <!-- 合并关系：源帖已被并入目标需求，点标签直接看目标帖 -->
                <button
                  v-if="post.mergedInto"
                  type="button"
                  class="post-merge-tag"
                  :title="t('mergedIntoLabel', locale, { n: post.mergedInto })"
                  @click.stop="selectPost(post.mergedInto!)"
                  @keydown.enter.stop
                  @keydown.space.stop.prevent="selectPost(post.mergedInto!)"
                >
                  <FbIcon name="merge" :size="12" />{{ t('mergedInto', locale, { n: post.mergedInto }) }}
                </button>
              </span>
            </div>
            <div class="post-meta">
              <span class="post-type"><FbIcon :name="post.typeIcon" :size="13" />{{ typeLabel(post.type) }}</span>
              <span v-if="post.category" class="post-category">{{ categoryLabel(post.category) }}</span>
              <span class="post-date ui-num">{{ formatDateTime(post.createdAt) }}</span>
              <span class="post-comments"><FbIcon name="message" :size="12" />{{ post.commentCount }}</span>
              <!-- 编号即复制按钮：点击复制 FR-xxxx（不打开详情） -->
              <button
                type="button"
                class="post-no"
                :title="t('copyPostNo', locale)"
                @click.stop="copyPostNo(post.postNo)"
              >{{ post.postNo }}</button>
            </div>
          </div>
        </article>
      </div>
    </div>

    <!-- 看板视图：按状态分列，卡片点击开右侧详情抽屉 -->
    <div v-else class="board-view">
      <KanbanBoard
        v-model:filter="boardType"
        v-model:query="boardQuery"
        :filters="boardTypeFilters"
        :columns="boardColumns"
        :filtered="boardFiltered"
        :filter-label="t('filterType', locale)"
        :search-placeholder="t('search', locale)"
        :search-label="t('boardSearchLabel', locale)"
        :clear-label="t('boardClearSearch', locale)"
        :empty-text="t('boardNoMatch', locale)"
        :idle-text="t('boardEmptyColumn', locale)"
        :instructions="t('boardHint', locale)"
        :status-text="boardStatusText"
      >
        <!-- 视图切换（看板/列表）与类型筛选、搜索同一行 -->
        <template #toolbar>
          <UiTabs v-model="view" :items="viewTabs" :aria-label="t('viewLabel', locale)" />
        </template>
        <template #default="{ column }">
          <KanbanCard
            v-for="post in column.items"
            :key="post.postNo"
            :item-id="post.postNo"
            :label="post.title"
            :pinned="post.isPinned"
            @open="selectPost(post.postNo)"
          >
            <template #title>
              <span class="kb-card-title">
                <span v-if="post.isPinned" class="post-pin" :title="t('pinned', locale)"><FbIcon name="pin" :size="13" /></span>{{ post.title }}
              </span>
              <!-- 合并关系：卡片本身点击开抽屉，这里用停止冒泡的按钮单独打开目标帖；
                   放标题下方而不是底栏，避免把底栏挤换行 -->
              <UiChip
                v-if="post.mergedInto"
                as="button"
                tone="brand"
                class="kb-merge-tag"
                :title="t('mergedIntoLabel', locale, { n: post.mergedInto })"
                @click.stop="selectPost(post.mergedInto!)"
              >
                <FbIcon name="merge" :size="12" />{{ t('mergedInto', locale, { n: post.mergedInto }) }}
              </UiChip>
              <UiChip
                v-if="post.status === 5 && post.releaseVersion"
                tone="brand"
                class="kb-release-tag"
              >
                {{ t('releasedIn', locale, { n: post.releaseVersion }) }}
              </UiChip>
              <BountyBadge
                class="kb-bounty-badge"
                :has-bounty="post.hasBounty"
                :bounty-no="post.bountyNo"
                :locale="locale"
              />
            </template>
            <template #meta>
              <span class="kb-inline"><FbIcon :name="post.typeIcon" :size="13" />{{ post.typeLabel }}</span>
              <span v-if="post.category" class="kb-category">{{ categoryLabel(post.category) }}</span>
              <span class="kb-date">{{ formatDateTime(post.createdAt) }}</span>
            </template>
            <template #footer>
              <VoteButton
                size="sm"
                :post-no="post.postNo"
                :count="post.voteCount"
                :has-voted="post.hasVoted"
                :api-base="apiBase"
                @update="(c, v) => onVoteUpdate(post.postNo, c, v)"
              />
              <UiChip><FbIcon name="message" :size="12" />{{ post.commentCount }}</UiChip>
              <!-- 编号弱化成底栏行尾的等宽小字，点击复制 -->
              <button
                type="button"
                class="kb-post-no"
                :title="t('copyPostNo', locale)"
                @click.stop="copyPostNo(post.postNo)"
              >{{ post.postNo }}</button>
            </template>
          </KanbanCard>
        </template>
      </KanbanBoard>
    </div>

    <!-- 提交弹窗 -->
    <UiModal
      v-if="showForm"
      :title="t('submitTitle', locale)"
      :subtitle="t('formTip', locale)"
      :close-label="t('close', locale)"
      width="760px"
      @close="closeForm"
    >
      <FeedbackForm ref="formRef" :api-base="apiBase" :locale="locale" embedded @done="onSubmitted" />
      <template #footer>
        <span v-if="!formRef?.canSubmit" class="modal-hint">
          <FbIcon name="alert" :size="14" /> {{ (formRef?.invalidTips || []).join('，') }}
        </span>
        <UiButton variant="ghost" @click="closeForm">{{ t('cancel', locale) }}</UiButton>
        <UiButton variant="primary" :disabled="!formRef?.canSubmit" @click="formRef?.submit()">
          {{ t('submitBtn', locale) }}
        </UiButton>
      </template>
    </UiModal>

    <!-- 提交成功 toast -->
    <Teleport to="body">
      <div v-if="toast" class="pool-toast" role="status">
        <span class="pool-toast-text">{{ toast.text }}</span>
        <a v-if="toast.link" :href="toast.link.href" class="pool-toast-link">{{ toast.link.label }}</a>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, onBeforeUnmount } from 'vue'
import StatusBadge from './StatusBadge.vue'
import BountyBadge from './BountyBadge.vue'
import FbIcon from './FbIcon.vue'
import FilterSelect from './FilterSelect.vue'
import VoteButton from './VoteButton.vue'
import FeedbackForm from './FeedbackForm.vue'
import KanbanBoard from '../kanban/KanbanBoard.vue'
import KanbanCard from '../kanban/KanbanCard.vue'
import UiButton from '../ui/UiButton.vue'
import UiChip from '../ui/UiChip.vue'
import UiInput from '../ui/UiInput.vue'
import UiModal from '../ui/UiModal.vue'
import UiStat from '../ui/UiStat.vue'
import UiTabs from '../ui/UiTabs.vue'
import { t, type Locale, type MessageKey } from './i18n'
import { formatDateTime } from './dateTime'
import { copyText } from './clipboard'
import { STATUS_GROUPS } from './status'

const props = defineProps<{
  apiBase: string
  locale: Locale
}>()

const emit = defineEmits<{
  (e: 'select-post', postNo: string): void
  (e: 'submitted'): void
}>()

interface Post {
  postNo: string
  title: string
  type: number
  typeLabel: string
  typeIcon: string
  status: number
  statusLabel: string
  category: string
  voteCount: number
  commentCount: number
  submitterName: string
  createdAt: string
  tags: Array<{ name: string; color: string }>
  hasVoted: boolean
  isPinned: boolean
  /** 被并入的目标需求编号（后端 merged_into）；null/缺省表示未合并 */
  mergedInto?: string | null
  /** 发布版本号（后端 release_version，管理员维护；已完成需求随哪个插件版本发布） */
  releaseVersion?: string | null
  /** 是否关联未删 Bug 悬赏（后端白名单，旧后端缺字段按 false 兜底） */
  hasBounty?: boolean
  /** 关联的悬赏编号（仅未删 bb_submissions；旧后端缺字段按 null 兜底） */
  bountyNo?: string | null
}

const loading = ref(true)
const posts = ref<Post[]>([])
const stats = ref({ totalPosts: 0, totalVotes: 0 })
const statusStats = ref<Array<{ status: number; count: number }>>([])
const view = ref<'list' | 'board'>(
  typeof window !== 'undefined' && window.innerWidth < 768 ? 'list' : 'board'
)
const showForm = ref(false)
const formRef = ref<InstanceType<typeof FeedbackForm> | null>(null)
// 状态筛选用四态组序号（下标对应 STATUS_GROUPS：0 待审核 / 1 处理中 / 2 已完成 / 3 未采纳）
const filterStatus = ref('')
const filterType = ref('')
const sortBy = ref('newest')
const searchKeyword = ref('')
// 看板自带的筛选/搜索：与列表视图的状态分开，避免两个视图互相污染
const boardType = ref('')
const boardQuery = ref('')

const viewTabs = computed(() => [
  { value: 'board', label: t('board', props.locale) },
  { value: 'list', label: t('list', props.locale) },
])

const statusOptions = computed(() => [
  { value: '', label: t('boardAllTypes', props.locale) },
  ...STATUS_GROUPS.map((g, i) => ({ value: String(i), label: t(g.key, props.locale) })),
])

const typeOptions = computed(() => [
  { value: '', label: t('boardAllTypes', props.locale) },
  { value: '1', label: t('type.feature', props.locale) },
  { value: '2', label: t('type.bug', props.locale) },
  { value: '3', label: t('type.improvement', props.locale) },
  { value: '4', label: t('type.question', props.locale) },
])

const sortOptions = computed(() => [
  { value: 'votes', label: t('sortVotes', props.locale) },
  { value: 'newest', label: t('sortNewest', props.locale) },
])

// 类型 -> FbIcon 图标名（原 emoji 载体已换成内联 SVG，看板卡片同样消费该字段）
const typeIcons: Record<number, string> = {
  1: 'plus-square', 2: 'bug', 3: 'trending-up', 4: 'help-circle',
}

const typeKeys: Record<number, MessageKey> = {
  1: 'type.feature', 2: 'type.bug', 3: 'type.improvement', 4: 'type.question',
}

function typeLabel(type: number): string {
  return typeKeys[type] ? t(typeKeys[type], props.locale) : ''
}

// 统计条里的分组计数：statusStats 是后端给的全量状态计数；
// 四态下每组只对应一个值（1/2/5/6），仍用 includes 兼容后端返回的历史值
function groupCount(groupIndex: number): number {
  const group = STATUS_GROUPS[groupIndex]
  if (!group) return 0
  return (statusStats.value || [])
    .filter(row => group.statuses.includes(row.status))
    .reduce((sum, row) => sum + row.count, 0)
}

// 看板类型筛选用胶囊：状态已经由列表达，这里只筛类型
const boardTypeFilters = computed(() => [
  { value: '', label: t('boardAllTypes', props.locale) },
  { value: '1', label: t('type.feature', props.locale) },
  { value: '2', label: t('type.bug', props.locale) },
  { value: '3', label: t('type.improvement', props.locale) },
  { value: '4', label: t('type.question', props.locale) },
])

const boardFiltered = computed(
  () => boardType.value !== '' || boardQuery.value.trim() !== ''
)

// 看板内做本地筛选：数据本来就一次最多 100 条（与列表同一个请求），本地过滤才能即时响应输入
const boardMatched = computed(() => {
  const needle = boardQuery.value.trim().toLocaleLowerCase()
  return posts.value.filter(p => {
    if (boardType.value && p.type !== Number(boardType.value)) return false
    if (!needle) return true
    return [p.title, p.postNo, typeLabel(p.type), categoryLabel(p.category)]
      .join(' ')
      .toLocaleLowerCase()
      .includes(needle)
  })
})

// 列序随 STATUS_GROUPS；列内置顶在前、组内时间倒序（看板口径独立于列表下拉）
const boardColumns = computed(() =>
  STATUS_GROUPS.map((group, index) => ({
    id: String(index),
    title: t(group.key, props.locale),
    color: group.color,
    items: boardMatched.value
      .filter(p => group.statuses.includes(p.status))
      .sort((a, b) => {
        if (!!a.isPinned !== !!b.isPinned) return a.isPinned ? -1 : 1
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
      }),
  }))
)

// 只给读屏播报结果数，视觉上由列头计数承担
const boardStatusText = computed(() =>
  boardFiltered.value
    ? t('boardResultCount', props.locale, { n: boardMatched.value.length })
    : ''
)

function categoryLabel(category: string): string {
  const key = `cat.${category}`
  const label = t(key as MessageKey, props.locale)
  return label === key ? category : label
}

// 服务端已按 status/type/sort 过滤与排序（置顶由后端 ORDER BY is_pinned DESC 保证），
// 这里只做旧接口不认参数时的本地兜底，不再重排——否则会打乱置顶优先序
const filteredPosts = computed(() => {
  let result = posts.value

  if (filterStatus.value !== '') {
    const group = STATUS_GROUPS[Number(filterStatus.value)]
    if (group) result = result.filter(p => group.statuses.includes(p.status))
  }
  if (filterType.value) {
    result = result.filter(p => p.type === Number(filterType.value))
  }

  return result
})

onMounted(loadData)
onMounted(() => window.addEventListener('keydown', onKeydown))
// 聚焦自动同步：从后台管理页改完状态切回本页（或切回标签页）时静默重拉，
// 不用用户手点刷新；30s 节流避免频繁切换打爆接口，不做定时轮询
onMounted(() => {
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('focus', onWindowFocus)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  window.removeEventListener('focus', onWindowFocus)
  if (toastTimer) clearTimeout(toastTimer)
})
// 筛选/排序交给服务端：本地过滤只兜底，翻页到 100 条以后的数据也能被筛到
watch([filterStatus, filterType, sortBy], () => {
  loadData()
})
// 切到看板：看板用的是自己那套类型胶囊，列表筛选若还在生效就只剩一列有数据。
// 重置由上面的筛选 watch 触发唯一一次 loadData，这里不再额外请求。
watch(view, (v) => {
  if (v !== 'board') return
  if (filterStatus.value !== '' || filterType.value !== '') {
    filterStatus.value = ''
    filterType.value = ''
  }
})

// 自动同步节流：上次成功拉取时间戳（Date.now()）
const AUTO_SYNC_INTERVAL = 30_000
let lastLoadedAt = 0

/** 在允许间隔内才重拉；正在加载或弹窗/模态层打开时不抢请求 */
function syncIfStale() {
  if (loading.value) return
  if (showForm.value) return
  if (Date.now() - lastLoadedAt < AUTO_SYNC_INTERVAL) return
  loadData()
}

function onVisibilityChange() {
  if (document.visibilityState === 'visible') syncIfStale()
}

function onWindowFocus() {
  syncIfStale()
}

function closeForm() {
  showForm.value = false
}

/** 提交成功后的编号 toast（本池弹窗与深链弹窗两个入口共用同一文案） */
interface SubmitOptions {
  /** 需求池表单勾选了「同时申请 Bug 悬赏」 */
  bountyIntent?: boolean
  /** 本次提交标题，用于拼悬赏页的 title 参数 */
  title?: string
}

interface ToastState {
  text: string
  link?: { href: string; label: string }
}

const TOAST_DURATION = 6000
const TOAST_DURATION_BOUNTY = 15000

function notifySubmitted(postNo?: string, opts?: SubmitOptions) {
  const base = postNo ? `${t('submitSuccess', props.locale)} ${postNo}` : t('submitSuccess', props.locale)

  // 勾选悬赏时 toast 延长到 15s 并追加「继续申请悬赏」链接；不自动跳转，避免打断用户
  if (opts?.bountyIntent && postNo) {
    const prefix = props.locale === 'en' ? '/en' : ''
    const href = `${prefix}/about/bounty?postNo=${encodeURIComponent(postNo)}&title=${encodeURIComponent(opts.title || '')}`
    showToast(base, {
      duration: TOAST_DURATION_BOUNTY,
      link: { href, label: t('bountyContinue', props.locale) },
    })
    return
  }

  showToast(base)
}

// 提交成功：关弹窗后立刻刷新列表/统计，并通知父级联动刷新动态；
// 表单内的成功块随弹窗卸载，编号改由底部 toast 展示（否则用户看不到提交结果）
function onSubmitted(postNo?: string, opts?: SubmitOptions) {
  closeForm()
  loadData()
  emit('submitted')
  notifySubmitted(postNo, opts)
}

const toast = ref<ToastState | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null

function showToast(msg: string, opts?: { duration?: number; link?: ToastState['link'] }) {
  toast.value = { text: msg, link: opts?.link }
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = null
    toastTimer = null
  }, opts?.duration ?? TOAST_DURATION)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && showForm.value) {
    closeForm()
  }
}

function applySearch() {
  loadData()
}

async function loadData() {
  loading.value = true
  try {
    const params = new URLSearchParams({ size: '100' })
    if (searchKeyword.value) params.set('keyword', searchKeyword.value)
    if (filterType.value) params.set('type', filterType.value)
    // 状态筛选用四态组：服务端按 status 逗号列表过滤（[1]/[2]/[5]/[6]）
    const group = filterStatus.value === '' ? null : STATUS_GROUPS[Number(filterStatus.value)]
    if (group) params.set('status', group.statuses.join(','))
    if (sortBy.value) params.set('sort', sortBy.value)

    const [postsRes, statsRes] = await Promise.all([
      fetch(`${props.apiBase}/feedback/posts?${params.toString()}`),
      fetch(`${props.apiBase}/feedback/stats`),
    ])

    const postsData = await postsRes.json()
    const statsData = await statsRes.json()

    if (postsData.code === 0) {
      posts.value = (postsData.data.items || []).map((p: any) => ({
        ...p,
        typeIcon: typeIcons[p.type] || '',
      }))
    }
    if (statsData.code === 0) {
      stats.value = { totalPosts: statsData.data.totalPosts, totalVotes: statsData.data.totalVotes }
      statusStats.value = statsData.data.statusStats || []
    }
    lastLoadedAt = Date.now()
  } catch (err) {
    console.error('Failed to load feedback data:', err)
  } finally {
    loading.value = false
  }
}

// 供父组件在深链弹窗提交成功后刷新本池数据、复用编号 toast；
// applyVoteUpdate 供详情抽屉投票后定向同步卡片票数与统计条
defineExpose({ reload: loadData, notifySubmitted, applyVoteUpdate: onVoteUpdate })

function selectPost(postNo: string) {
  emit('select-post', postNo)
}

function onVoteUpdate(postNo: string, count: number, hasVoted: boolean) {
  const post = posts.value.find(p => p.postNo === postNo)
  if (post) {
    post.voteCount = count
    post.hasVoted = hasVoted
  }
  if (stats.value) {
    stats.value.totalVotes = hasVoted
      ? stats.value.totalVotes + 1
      : stats.value.totalVotes - 1
  }
}

/** 点击编号复制：成功后复用底部 toast，失败静默（title 已提示可复制） */
async function copyPostNo(postNo: string) {
  const ok = await copyText(postNo)
  if (ok) showToast(t('copiedPostNo', props.locale, { no: postNo }))
}
</script>

<style scoped>
.feedback-pool {
  min-width: 0;
}

/* 页头 */
.pool-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
}

.pool-title {
  margin: 6px 0 4px;
  border: none;
  padding: 0;
  font-size: clamp(1.6rem, 3vw, 2.1rem);
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
  color: var(--ui-fg);
}

.pool-sub {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.7;
  color: var(--ui-fg-muted);
}

.pool-head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-plus {
  font-size: 15px;
  line-height: 1;
}

.refresh-icon {
  display: inline-block;
  line-height: 1;
}

.refresh-icon.spinning {
  animation: refresh-spin 0.8s linear infinite;
}

@keyframes refresh-spin {
  to {
    transform: rotate(360deg);
  }
}

/* 统计条：压成一条紧凑横条（数字 + 标签同行、发丝线分隔），
   原来 4 张独立小卡要 94px，这里 ~44px，把首屏高度让给看板 */
.pool-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1px;
  margin-bottom: 14px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-card);
  background: var(--ui-border);
  overflow: hidden;
}

.pool-stats :deep(.ui-stat) {
  flex-direction: row;
  align-items: baseline;
  gap: 6px;
  padding: 9px 14px;
  border: none;
  border-radius: 0;
  background: var(--ui-surface);
}

.pool-stats :deep(.ui-stat-value) {
  font-size: 18px;
  line-height: 1.3;
}

/* 列表视图 */
.list-view {
  min-width: 0;
}

.list-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding-bottom: 12px;
}

/* 视图切换与筛选之间加一条竖分隔，避免两排胶囊连成一片 */
.list-filter-sep {
  width: 1px;
  height: 18px;
  margin: 0 2px;
  background: var(--ui-border);
}

.filter-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.filter-label {
  font-size: 12px;
  color: var(--ui-fg-muted);
  white-space: nowrap;
}

.list-search {
  width: 220px;
  margin-left: auto;
}

.pool-empty {
  padding: 48px 16px;
  border: 1px dashed var(--ui-border);
  border-radius: var(--ui-radius-card);
  text-align: center;
  font-size: 13px;
  color: var(--ui-fg-muted);
}

.post-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.post-row {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 14px 16px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-card);
  background: var(--ui-surface);
  cursor: pointer;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.post-row:hover {
  border-color: color-mix(in srgb, var(--ui-accent) 45%, var(--ui-border));
  box-shadow: var(--ui-shadow-md);
}

.post-row:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--ui-surface), 0 0 0 4px var(--ui-ring);
}

.post-vote {
  flex-shrink: 0;
}

.post-body {
  min-width: 0;
  flex: 1;
}

.post-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
}

.post-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.45;
  color: var(--ui-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.post-pin {
  margin-right: 4px;
  color: var(--ui-fg-muted);
}

/* 状态徽章 + 合并标签同行右对齐，窄屏可换行 */
.post-status-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  flex-shrink: 0;
}

/* 合并标签：沿用发丝线胶囊语言，只在悬停/聚焦时显强调色 */
.post-merge-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 8px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-pill);
  background: transparent;
  font: inherit;
  font-size: 11px;
  line-height: 1;
  color: var(--ui-fg-muted);
  white-space: nowrap;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}

.post-merge-tag:hover {
  border-color: color-mix(in srgb, var(--ui-accent) 45%, var(--ui-border));
  background: var(--ui-accent-soft);
  color: var(--ui-accent);
}

.post-merge-tag:focus-visible {
  outline: none;
  border-color: var(--ui-accent);
  box-shadow: 0 0 0 2px var(--ui-ring);
}

/* 发布版本徽章：绿色系，与周报/通知邮件的「已随 vX 发布」同款语义 */
.post-release-tag {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border: 1px solid #bbf7d0;
  border-radius: var(--ui-radius-pill);
  background: #ecfdf3;
  font-size: 11px;
  line-height: 1;
  font-weight: 600;
  color: #15803d;
  white-space: nowrap;
}

.kb-release-tag {
  color: #15803d;
  border-color: #bbf7d0;
  background: #ecfdf3;
}

.post-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  font-size: 12px;
  color: var(--ui-fg-muted);
}

.post-type,
.post-comments {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.post-category {
  padding: 1px 8px;
  border-radius: var(--ui-radius-pill);
  background: var(--ui-accent-soft);
  color: var(--ui-accent);
}

/* 编号即复制按钮：视觉上保持小字，悬停/聚焦才显强调色 */
.post-no,
.kb-post-no {
  border: none;
  padding: 0;
  background: transparent;
  font-family: var(--vp-font-family-mono, monospace);
  font-size: 11px;
  line-height: 1.4;
  color: inherit;
  cursor: pointer;
  border-radius: 4px;
  transition: color 0.15s ease;
}

.post-no:hover,
.kb-post-no:hover {
  color: var(--ui-accent);
}

.post-no:focus-visible,
.kb-post-no:focus-visible {
  outline: none;
  color: var(--ui-accent);
  box-shadow: 0 0 0 2px var(--ui-ring);
}

/* 看板视图 */
.board-view {
  min-width: 0;
}

.kb-inline {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.kb-category {
  color: var(--ui-accent);
}

.kb-date {
  font-variant-numeric: tabular-nums;
}

/* 编号钉在底栏行尾，弱化成等宽小字（原来占一个胶囊） */
.kb-post-no {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}

/* 合并标签排在标题下方，不参与底栏排布 */
.kb-merge-tag {
  display: inline-flex;
  margin-top: 6px;
  margin-left: 0;
}

.kb-bounty-badge {
  margin-top: 6px;
  margin-left: 0;
}

/* 提交弹窗校验提示 */
.modal-hint {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-right: auto;
  font-size: 12px;
  font-weight: 500;
  color: #d97706;
}

/* 提交成功 toast */
.pool-toast {
  position: fixed;
  left: 50%;
  bottom: 32px;
  z-index: 1200;
  display: flex;
  max-width: min(90vw, 520px);
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 18px;
  transform: translateX(-50%);
  border: 1px solid color-mix(in srgb, #10b981 55%, var(--ui-border));
  border-radius: 12px;
  background: color-mix(in srgb, #10b981 12%, var(--ui-surface));
  box-shadow: var(--ui-shadow-md);
  text-align: center;
}

.pool-toast-text {
  font-size: 13px;
  font-weight: 500;
  color: #059669;
}

.dark .pool-toast-text {
  color: #34d399;
}

.pool-toast-link {
  font-size: 13px;
  font-weight: 600;
  color: #047857;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.dark .pool-toast-link {
  color: #6ee7b7;
}

@media (max-width: 860px) {
  .pool-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .pool-head-actions {
    width: 100%;
  }

  .pool-head-actions > * {
    flex: 1;
  }

  /* 校验提示独占一行，取消/提交两个按钮不被挤散 */
  .modal-hint {
    flex-basis: 100%;
    margin-right: 0;
  }

  .list-filters {
    gap: 6px;
  }

  .list-search {
    width: 100%;
    margin-left: 0;
  }

  .post-title {
    white-space: normal;
  }
}

@media (prefers-reduced-motion: reduce) {
  .post-row {
    transition: none;
  }
}
</style>
