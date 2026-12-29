<template>
  <section id="bounty-lookup" class="bounty-lookup" :class="{ embedded }">
    <template v-if="!embedded">
      <h2>{{ t('lookup.title', locale) }}</h2>
      <p class="section-sub">{{ t('lookup.subtitle', locale) }}</p>
    </template>

    <form class="lookup-form" novalidate @submit.prevent="lookup">
      <div class="lookup-fields">
        <div class="form-group">
          <label for="bounty-lookup-no">{{ t('lookup.no', locale) }}</label>
          <input
            id="bounty-lookup-no"
            v-model="submissionNo"
            type="text"
            maxlength="10"
            autocomplete="off"
            :placeholder="t('lookup.noPlaceholder', locale)"
          />
        </div>
        <div class="form-group">
          <label for="bounty-lookup-email">{{ t('lookup.email', locale) }}</label>
          <input
            id="bounty-lookup-email"
            v-model="email"
            type="email"
            maxlength="120"
            autocomplete="email"
            :placeholder="t('lookup.emailPlaceholder', locale)"
          />
        </div>
        <button type="submit" class="lookup-btn" :disabled="loading || !canQuery">
          {{ loading ? t('lookup.searching', locale) : t('lookup.submit', locale) }}
        </button>
      </div>
      <p class="privacy-hint">{{ t('lookup.privacy', locale) }}</p>
    </form>

    <p v-if="error" class="lookup-error" role="alert">{{ error }}</p>

    <div v-if="result" class="result-card" aria-live="polite">
      <div class="result-head">
        <div>
          <span class="result-no">{{ result.submissionNo }}</span>
          <h3 class="result-title">{{ result.title }}</h3>
        </div>
        <div class="badge-row">
          <span class="badge" :style="{ '--badge-color': statusColor(result.status) }">
            <span class="badge-dot" aria-hidden="true"></span>{{ statusLabel(result.status, locale) }}
          </span>
          <span
            v-if="result.validity"
            class="badge"
            :style="{ '--badge-color': validityColor(result.validity) }"
          >
            <span class="badge-dot" aria-hidden="true"></span>{{ validityLabel(result.validity, locale) }}
          </span>
          <span
            v-if="result.severityFinal"
            class="badge"
            :style="{ '--badge-color': severityColor(result.severityFinal) }"
          >
            <span class="badge-dot" aria-hidden="true"></span>{{ severityLabel(result.severityFinal, locale) }}
          </span>
        </div>
      </div>

      <div class="result-grid">
        <div v-if="result.rewardAmount > 0" class="result-cell">
          <span class="cell-label">{{ t('lookup.reward', locale) }}</span>
          <span class="cell-value reward">{{ formatMoney(result.rewardAmount) }}</span>
        </div>
        <div v-if="result.postNo" class="result-cell">
          <span class="cell-label">{{ t('lookup.related', locale) }}</span>
          <button
            v-if="isValidPostNo(result.postNo)"
            type="button"
            class="cell-value related-link"
            :title="t('lookup.relatedOpen', locale)"
            @click.stop.prevent="openRelatedPost"
          >{{ result.postNo }}</button>
          <span v-else class="cell-value">{{ result.postNo }}</span>
        </div>
        <div class="result-cell">
          <span class="cell-label">{{ t('lookup.createdAt', locale) }}</span>
          <span class="cell-value">{{ formatDateTime(result.createdAt) }}</span>
        </div>
        <div v-if="result.reviewedAt" class="result-cell">
          <span class="cell-label">{{ t('lookup.reviewedAt', locale) }}</span>
          <span class="cell-value">{{ formatDateTime(result.reviewedAt) }}</span>
        </div>
        <div v-if="result.paidAt" class="result-cell">
          <span class="cell-label">{{ t('lookup.paidAt', locale) }}</span>
          <span class="cell-value">{{ formatDateTime(result.paidAt) }}</span>
        </div>
      </div>

      <div v-if="result.reviewNote" class="review-note">
        <span class="cell-label">{{ t('lookup.reviewNote', locale) }}</span>
        <p>{{ result.reviewNote }}</p>
      </div>

      <!-- 报告内容：提交人正文，按描述/复现/预期/实际顺序仅展示非空字段；
           统一走 renderRichText（escape-first），复用 .comment-content 的富文本样式 -->
      <div v-if="reportFields.length" class="report-content">
        <h4>{{ t('lookup.reportContent', locale) }}</h4>
        <div v-for="field in reportFields" :key="field.key" class="report-field">
          <span class="cell-label">{{ field.label }}</span>
          <div class="comment-content" v-html="renderRichText(field.value)"></div>
        </div>
      </div>

      <div v-if="result.timeline && result.timeline.length" class="timeline">
        <h4>{{ t('lookup.timeline', locale) }}</h4>
        <div v-for="(entry, i) in result.timeline" :key="i" class="timeline-item">
          <span class="timeline-dot" :style="{ background: statusColor(entry.toStatus) }"></span>
          <div class="timeline-body">
            <span class="timeline-action">
              {{ actionLabel(entry.action, locale) }}
              <template v-if="entry.toStatus"> · {{ statusLabel(entry.toStatus, locale) }}</template>
            </span>
            <span v-if="entry.note" class="timeline-note">{{ entry.note }}</span>
            <span class="timeline-time">{{ formatDateTime(entry.createdAt) }}</span>
          </div>
        </div>
      </div>

      <div v-if="result.attachments && result.attachments.length" class="result-attachments">
        <h4>{{ t('lookup.attachments', locale) }}</h4>
        <ul>
          <li v-for="(att, i) in result.attachments" :key="i">
            <span class="att-file">{{ att.fileName }}</span>
            <span class="att-size">{{ formatSize(att.fileSize) }}</span>
          </li>
        </ul>
      </div>

      <!-- 沟通记录（2026-12-16）：官方 ↔ 提交人按时间正序线性对话，纯文本插值不渲染 HTML -->
      <div class="bounty-comments">
        <h4>{{ t('lookup.comments', locale) }}</h4>
        <div v-if="result.comments.length" class="comment-list">
          <div
            v-for="(c, i) in result.comments"
            :key="`c-${c.id}-${i}`"
            class="comment-item"
            :class="{ official: c.authorType === 2 }"
          >
            <div class="comment-head">
              <span class="comment-author">{{ commentAuthorLabel(c) }}</span>
              <span class="comment-time">{{ formatDateTime(c.createdAt) }}</span>
            </div>
            <!-- 沟通记录走 renderRichText（escape-first）：<br> 已承担换行，
                 这里用 div 而非 p —— p 里塞 <pre> 会被 HTML 解析规则掀开 -->
            <div class="comment-content" v-html="renderRichText(c.content)"></div>
          </div>
        </div>
        <p v-else class="comment-empty">{{ t('lookup.commentsEmpty', locale) }}</p>

        <!-- 补充评论：鉴权用 lookup 成功时记下的编号+邮箱，不读可能已被改动的输入框 -->
        <form v-if="queried" class="comment-form" novalidate @submit.prevent="submitComment">
          <label class="comment-label" for="bounty-comment-content">
            <span>{{ t('lookup.commentForm', locale) }}</span>
            <span class="comment-count">{{ commentContent.length }}/{{ COMMENT_MAX }}</span>
          </label>
          <textarea
            id="bounty-comment-content"
            v-model="commentContent"
            class="comment-textarea"
            rows="3"
            :maxlength="COMMENT_MAX"
            :placeholder="t('lookup.commentPlaceholder', locale)"
            :disabled="commentSubmitting"
          ></textarea>
          <p class="comment-target">{{ t('lookup.commentTarget', locale, { no: queried.submissionNo }) }}</p>
          <p v-if="commentError" class="comment-error" role="alert">{{ commentError }}</p>
          <p v-else-if="commentSuccess" class="comment-success" role="status">{{ commentSuccess }}</p>
          <button type="submit" class="comment-submit" :disabled="commentSubmitting">
            {{ commentSubmitting ? t('lookup.commentSubmitting', locale) : t('lookup.commentSubmit', locale) }}
          </button>
        </form>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { t, type Locale, type MessageKey } from './i18n'
import { formatDateTime } from '../feedback/dateTime'
import { renderRichText } from '../feedback/richText.mjs'
import {
  actionLabel,
  formatMoney,
  severityColor,
  severityLabel,
  statusColor,
  statusLabel,
  validityColor,
  validityLabel,
} from './bountyStatus'

const props = defineProps<{
  apiBase: string
  locale: Locale
  /** 弹窗模式：标题/副标题由 UiModal 承担 */
  embedded?: boolean
  /** 从提交成功弹窗带过来的编号，直接预填 */
  initialNo?: string
}>()

const emit = defineEmits<{
  /** 点关联 FR-xxxx：由 BountyPage 复用 FeedbackDetailDrawer 原地打开，URL 不变 */
  (e: 'open-post', postNo: string): void
}>()

interface TimelineEntry {
  action: string
  toStatus: number
  note?: string | null
  createdAt: string
}

interface LookupAttachment {
  fileName: string
  mimeType: string
  fileSize: number
}

interface LookupResult {
  submissionNo: string
  title: string
  status: number
  validity: number
  severityFinal: number
  rewardAmount: number
  currency: string
  reviewNote?: string | null
  /** 提交人正文四字段：旧后端缺字段按 '' 兜底 */
  description: string
  reproduceSteps: string
  expectedBehavior: string
  actualBehavior: string
  createdAt: string
  reviewedAt?: string | null
  paidAt?: string | null
  postNo?: string | null
  timeline?: TimelineEntry[]
  attachments?: LookupAttachment[]
  /** 沟通记录：接口缺字段（旧后端）按空数组兜底 */
  comments: LookupComment[]
}

interface LookupComment {
  id: number
  /** 1=提交人，2=官方 */
  authorType: number
  authorName: string
  content: string
  createdAt: string
}

/** 评论内容上限，与后端 `POST /api/v1/bounty/comments` 的 1..2000 一致 */
const COMMENT_MAX = 2000

const submissionNo = ref('')
const email = ref('')
const loading = ref(false)
const error = ref('')
const result = ref<LookupResult | null>(null)

/**
 * 上一次查询成功时的「编号 + 邮箱」对。
 * 补充评论与提交后刷新都用它：用户查完再改输入框，不该把评论挂到另一条记录上。
 */
const queried = ref<{ submissionNo: string; email: string } | null>(null)

const commentContent = ref('')
const commentSubmitting = ref(false)
const commentError = ref('')
const commentSuccess = ref('')

// 一开始编辑就清掉上一次的错误提示，避免旧红字挂着
watch(commentContent, () => {
  if (commentError.value) commentError.value = ''
})

// 提交成功弹窗带过来的编号直接预填，省一次手抄
watch(
  () => props.initialNo,
  (value) => {
    if (value) submissionNo.value = value
  },
  { immediate: true }
)

const canQuery = computed(() => !!submissionNo.value.trim() && !!email.value.trim())

/** 仅合法 FR-\d{1,6} 可点开右侧详情抽屉；其余字符串只作纯文本展示 */
function isValidPostNo(postNo: unknown): postNo is string {
  return typeof postNo === 'string' && /^FR-\d{1,6}$/.test(postNo)
}

function openRelatedPost() {
  const no = result.value?.postNo
  if (isValidPostNo(no)) emit('open-post', no)
}

function formatSize(bytes: number): string {
  if (bytes == null) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** 评论作者展示名：官方固定走 i18n（英文页不混中文），提交人优先用后端派生的名字 */
function commentAuthorLabel(c: LookupComment): string {
  if (c.authorType === 2) return t('lookup.commentAuthorOfficial', props.locale)
  if (props.locale === 'zh' && c.authorName) return c.authorName
  return t('lookup.commentAuthorSubmitter', props.locale)
}

/** 沟通记录归一化：旧后端不返回 comments 字段时按空数组处理，不因缺字段崩页面 */
function normalizeComments(raw: unknown): LookupComment[] {
  if (!Array.isArray(raw)) return []
  return raw.map((item, index) => {
    const row = (item || {}) as Record<string, unknown>
    return {
      id: Number(row.id) || index,
      authorType: Number(row.authorType) === 2 ? 2 : 1,
      authorName: typeof row.authorName === 'string' ? row.authorName : '',
      content: typeof row.content === 'string' ? row.content : '',
      createdAt: typeof row.createdAt === 'string' ? row.createdAt : '',
    }
  })
}

function normalizeResult(raw: unknown): LookupResult {
  const src = (raw || {}) as LookupResult
  const text = (value: unknown) => (typeof value === 'string' ? value : '')
  return {
    ...src,
    description: text(src.description),
    reproduceSteps: text(src.reproduceSteps),
    expectedBehavior: text(src.expectedBehavior),
    actualBehavior: text(src.actualBehavior),
    comments: normalizeComments(src.comments),
  }
}

/** 提交人正文展示顺序：问题描述 / 复现步骤 / 预期行为 / 实际行为，空字段不渲染 */
const REPORT_FIELDS: Array<{
  key: 'description' | 'reproduceSteps' | 'expectedBehavior' | 'actualBehavior'
  labelKey: MessageKey
}> = [
  { key: 'description', labelKey: 'lookup.reportDescription' },
  { key: 'reproduceSteps', labelKey: 'lookup.reportSteps' },
  { key: 'expectedBehavior', labelKey: 'lookup.reportExpected' },
  { key: 'actualBehavior', labelKey: 'lookup.reportActual' },
]

const reportFields = computed(() => {
  const r = result.value
  if (!r) return []
  return REPORT_FIELDS
    .map(({ key, labelKey }) => ({ key, label: t(labelKey, props.locale), value: r[key] || '' }))
    .filter((field) => field.value.trim() !== '')
})

interface LookupResponse {
  ok: boolean
  status: number
  data: any
  /** 网络层失败（没拿到响应），与业务错误区分 */
  network: boolean
}

async function requestLookup(no: string, mail: string): Promise<LookupResponse> {
  try {
    const res = await fetch(`${props.apiBase}/bounty/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ submissionNo: no, email: mail }),
    })
    let data: any = null
    try {
      data = await res.json()
    } catch {
      data = null
    }
    return { ok: res.ok, status: res.status, data, network: false }
  } catch (err) {
    console.error(err)
    return { ok: false, status: 0, data: null, network: true }
  }
}

function applyLookupError(res: LookupResponse) {
  if (res.network) {
    error.value = t('lookup.networkError', props.locale)
  } else if (res.status === 429) {
    error.value = t('lookup.rateLimited', props.locale)
  } else if (res.status === 400 && res.data && typeof res.data.message === 'string' && res.data.message) {
    error.value = res.data.message
  } else {
    // 编号不存在与邮箱不匹配统一提示，避免被用来枚举编号
    error.value = t('lookup.notFound', props.locale)
  }
}

async function lookup() {
  error.value = ''
  result.value = null
  queried.value = null
  commentError.value = ''
  commentSuccess.value = ''

  if (!canQuery.value) {
    error.value = t('lookup.required', props.locale)
    return
  }

  const no = submissionNo.value.trim()
  const mail = email.value.trim()

  loading.value = true
  try {
    const res = await requestLookup(no, mail)
    if (res.data && res.data.code === 0 && res.data.data) {
      result.value = normalizeResult(res.data.data)
      queried.value = { submissionNo: no, email: mail }
    } else {
      applyLookupError(res)
    }
  } finally {
    loading.value = false
  }
}

/** 评论提交成功后按「已查询的编号+邮箱」重查，刷新沟通记录；刷新失败保留旧结果不报错 */
async function refreshLookup() {
  const pair = queried.value
  if (!pair) return
  const res = await requestLookup(pair.submissionNo, pair.email)
  if (res.data && res.data.code === 0 && res.data.data) {
    result.value = normalizeResult(res.data.data)
  }
}

async function submitComment() {
  const pair = queried.value
  if (!pair || commentSubmitting.value) return

  commentError.value = ''
  commentSuccess.value = ''

  const content = commentContent.value.trim()
  if (!content) {
    commentError.value = t('lookup.commentRequired', props.locale)
    return
  }
  if (content.length > COMMENT_MAX) {
    commentError.value = t('lookup.commentTooLong', props.locale)
    return
  }

  commentSubmitting.value = true
  try {
    const res = await fetch(`${props.apiBase}/bounty/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submissionNo: pair.submissionNo,
        email: pair.email,
        content,
      }),
    })
    let data: any = null
    try {
      data = await res.json()
    } catch {
      data = null
    }

    if (res.ok && data && data.code === 0) {
      commentContent.value = ''
      commentSuccess.value = t('lookup.commentSuccess', props.locale)
      await refreshLookup()
    } else {
      // 失败保留输入：404（编号/邮箱不匹配）、400（超长或联系方式已清除）、429（限流）
      const message = data && typeof data.message === 'string' ? data.message.trim() : ''
      if (message) {
        commentError.value = message
      } else if (res.status === 429) {
        commentError.value = t('lookup.commentRateLimited', props.locale)
      } else if (res.status === 404) {
        commentError.value = t('lookup.notFound', props.locale)
      } else {
        commentError.value = t('lookup.commentFailed', props.locale)
      }
    }
  } catch (err) {
    commentError.value = t('lookup.commentNetworkError', props.locale)
    console.error(err)
  } finally {
    commentSubmitting.value = false
  }
}
</script>

<style scoped>
.bounty-lookup {
  max-width: 880px;
  margin: 0 auto;
  padding: 3.5rem 0 0;
  scroll-margin-top: calc(var(--vp-nav-height) + 16px);
}

.bounty-lookup h2 {
  margin: 0 0 0.5rem;
  font-size: clamp(1.5rem, 3vw, 2rem);
  text-align: center;
}

.section-sub {
  margin: 0 auto 1.25rem;
  max-width: 680px;
  text-align: center;
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
  line-height: 1.7;
}

.lookup-form {
  padding: 1.25rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
}

.lookup-fields {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) auto;
  gap: 0.75rem;
  align-items: end;
}

.form-group label {
  display: block;
  margin-bottom: 0.375rem;
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--vp-c-text-2);
}

.form-group input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 1rem;
}

.form-group input:focus {
  outline: none;
  border-color: var(--vp-c-brand-1);
}

.lookup-btn {
  height: 42px;
  padding: 0 1.25rem;
  border: none;
  border-radius: 8px;
  background: var(--vp-c-brand-1);
  color: #fff;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.lookup-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.privacy-hint {
  margin: 0.625rem 0 0;
  font-size: 0.74rem;
  color: var(--ui-fg-muted);
}

.lookup-error {
  margin: 0.875rem 0 0;
  padding: 0.7rem 0.9rem;
  border: 1px solid #ef4444;
  border-radius: 8px;
  background: color-mix(in srgb, #ef4444 8%, var(--vp-c-bg));
  color: #ef4444;
  font-size: 0.85rem;
  text-align: center;
}

.result-card {
  margin-top: 1rem;
  padding: 1.25rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 12px;
  background: var(--vp-c-bg);
}

.result-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.result-no {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--vp-c-brand-1);
  letter-spacing: 0.02em;
}

.result-title {
  margin: 0.2rem 0 0;
  font-size: 1.05rem;
  line-height: 1.5;
  color: var(--vp-c-text-1);
}

.badge-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--badge-color) 12%, var(--vp-c-bg));
  color: var(--badge-color);
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
}

.badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--badge-color);
}

.result-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 0.75rem;
  margin-top: 1rem;
}

.result-cell {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  padding: 0.625rem 0.75rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
}

.cell-label {
  font-size: 0.72rem;
  color: var(--ui-fg-muted);
}

.cell-value {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.cell-value.reward {
  color: #059669;
}

button.related-link {
  align-self: flex-start;
  border: none;
  padding: 0;
  background: transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.related-link {
  color: var(--vp-c-brand-1);
  text-decoration: none;
}

.related-link:hover {
  text-decoration: underline;
}

button.related-link:focus-visible {
  outline: none;
  border-radius: 4px;
  box-shadow: 0 0 0 2px var(--ui-ring);
}

.review-note {
  margin-top: 0.875rem;
  padding: 0.75rem 0.875rem;
  border-left: 3px solid var(--vp-c-brand-1);
  border-radius: 0 8px 8px 0;
  background: var(--vp-c-bg-soft);
}

.review-note p {
  margin: 0.25rem 0 0;
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
  line-height: 1.7;
  white-space: pre-wrap;
}

.timeline {
  margin-top: 1.25rem;
}

.timeline h4,
.result-attachments h4 {
  margin: 0 0 0.5rem;
  font-size: 0.85rem;
  color: var(--vp-c-text-2);
}

.timeline-item {
  display: flex;
  gap: 0.625rem;
  padding: 0 0 0.75rem;
  position: relative;
}

.timeline-item:not(:last-child)::before {
  content: '';
  position: absolute;
  left: 4px;
  top: 12px;
  bottom: 0;
  width: 1px;
  background: var(--vp-c-border);
}

.timeline-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  margin-top: 4px;
  flex-shrink: 0;
  z-index: 1;
}

.timeline-body {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}

.timeline-action {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.timeline-note {
  font-size: 0.8rem;
  color: var(--vp-c-text-2);
  white-space: pre-wrap;
}

.timeline-time {
  font-size: 0.72rem;
  color: var(--ui-fg-muted);
}

.result-attachments {
  margin-top: 1.25rem;
}

.result-attachments ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.result-attachments li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.375rem 0;
  border-bottom: 1px dashed var(--vp-c-border);
  font-size: 0.82rem;
}

.result-attachments li:last-child {
  border-bottom: none;
}

.att-file {
  color: var(--vp-c-text-1);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.att-size {
  color: var(--ui-fg-muted);
  white-space: nowrap;
}

@media (max-width: 640px) {
  .lookup-fields {
    grid-template-columns: 1fr;
  }

  .lookup-btn {
    width: 100%;
  }
}

/* 组件库语言：12px 输入、胶囊按钮、16px 结果卡 */
.lookup-form {
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-card);
  /* 与提交表单、结果卡同一种白卡，不再单独用浅灰底 */
  background: var(--ui-surface);
}

.lookup-fields input {
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-field);
  background: var(--ui-surface);
  font-size: 13px;
  color: var(--ui-fg);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.lookup-fields input:focus {
  border-color: var(--ui-border-strong);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-fg) 6%, transparent);
}

.lookup-btn {
  height: 36px;
  border: none;
  border-radius: var(--ui-radius-pill);
  background: var(--ui-accent);
  font-size: 13px;
  font-weight: 500;
}

.result-card {
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-card);
  background: var(--ui-surface);
}

.result-no {
  font-family: var(--vp-font-family-mono, monospace);
}

.badge {
  border-radius: var(--ui-radius-pill);
}

@media (max-width: 640px) {
  .lookup-fields input {
    font-size: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lookup-fields input {
    transition: none;
  }
}
</style>

<style scoped>
/* 审核结果里的字段格：去掉灰底小方盒，改成发丝线分隔的干净数据网格 */
.result-grid {
  gap: 12px 24px;
  margin-top: 14px;
}

.result-cell {
  padding: 8px 0 0;
  border: none;
  border-top: 1px solid var(--ui-border);
  border-radius: 0;
  background: transparent;
}

.cell-label {
  font-size: 11px;
  color: var(--ui-fg-muted);
}

.cell-value {
  font-size: 13px;
}

.cell-value.reward {
  color: var(--ui-accent);
}

.review-note {
  border-left: 2px solid var(--ui-accent);
  border-radius: 0 var(--ui-radius-field) var(--ui-radius-field) 0;
  background: var(--ui-surface-muted);
}

.review-note p {
  font-size: 13px;
  line-height: 1.7;
  color: var(--ui-fg-soft);
}

.timeline h4,
.result-attachments h4 {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ui-fg-muted);
}

.timeline-action {
  font-size: 13px;
}

.timeline-note {
  font-size: 12px;
  color: var(--ui-fg-soft);
}

.timeline-time {
  font-size: 11px;
  color: var(--ui-fg-muted);
}

.result-attachments li {
  font-size: 12px;
  color: var(--ui-fg-soft);
}
</style>

<style scoped>
/* 弹窗模式：外壳交给 UiModal；查询卡与结果卡都退成内容。
   section 自带 3.5rem 顶部留白（页内排版用），弹窗里必须清掉 */
.bounty-lookup.embedded {
  padding: 0;
}

.bounty-lookup.embedded .lookup-form {
  padding: 14px 16px;
  border: none;
  border-radius: var(--ui-radius-field);
  background: var(--ui-surface-muted);
}

.bounty-lookup.embedded .lookup-fields {
  grid-template-columns: 1fr;
}

.bounty-lookup.embedded .lookup-btn {
  width: 100%;
}

.bounty-lookup.embedded .result-card {
  margin-top: 14px;
  background: var(--ui-surface-muted);
}
</style>

<style scoped>
/* 报告内容与沟通记录：沿用组件库 token，深浅色自动跟随 */
.report-content {
  min-width: 0;
  margin-top: 1.25rem;
  padding-top: 14px;
  border-top: 1px solid var(--ui-border);
}

.report-content h4 {
  margin: 0 0 10px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ui-fg-muted);
}

.report-field {
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-field);
  background: var(--ui-surface-muted);
}

.report-field + .report-field {
  margin-top: 8px;
}

.report-field .comment-content {
  margin-top: 4px;
}

.bounty-comments {
  margin-top: 1.25rem;
  padding-top: 14px;
  border-top: 1px solid var(--ui-border);
}

.bounty-comments h4 {
  margin: 0 0 10px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ui-fg-muted);
}

.comment-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.comment-item {
  padding: 10px 12px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-field);
  background: var(--ui-surface-muted);
}

/* 官方回复：描边 + 品牌浅底，与提交人气泡一眼区分 */
.comment-item.official {
  border-color: color-mix(in srgb, var(--ui-accent) 40%, var(--ui-border));
  background: var(--ui-accent-soft);
}

.comment-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.comment-author {
  font-size: 12px;
  font-weight: 600;
  color: var(--ui-fg);
}

.comment-item.official .comment-author {
  color: var(--ui-accent);
}

.comment-time {
  margin-left: auto;
  font-size: 11px;
  color: var(--ui-fg-muted);
}

.comment-content {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
  color: var(--ui-fg-soft);
  /* 换行由 renderRichText 输出 <br>，不能再留 pre-wrap，否则叠成双倍换行 */
  overflow-wrap: anywhere;
}

/* 富文本最小样式（T-CommentLinkRender）：等宽、浅底、可横向滚动 */
.comment-content :deep(code) {
  padding: 0.1em 0.35em;
  border-radius: 4px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-family: var(--vp-font-family-mono);
  font-size: 0.875em;
}

.comment-content :deep(pre) {
  margin: 0.5rem 0;
  padding: 0.625rem 0.75rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-family: var(--vp-font-family-mono);
  font-size: 0.8125rem;
  line-height: 1.6;
  white-space: pre;
  overflow-x: auto;
}

.comment-content :deep(pre code) {
  padding: 0;
  border-radius: 0;
  background: none;
  font-size: inherit;
}

.comment-content :deep(a) {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
  text-underline-offset: 2px;
  /* 长 URL 不撑破容器 */
  word-break: break-all;
}

.comment-empty {
  margin: 0;
  font-size: 12px;
  color: var(--ui-fg-muted);
}

.comment-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 14px;
  padding: 14px 16px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-field);
  background: var(--ui-surface-muted);
}

.comment-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--ui-fg-muted);
}

.comment-count {
  font-size: 11px;
  font-weight: 400;
  color: var(--ui-fg-muted);
  font-variant-numeric: tabular-nums;
}

.comment-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-field);
  background: var(--ui-surface);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.7;
  color: var(--ui-fg);
  resize: vertical;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.comment-textarea:focus {
  outline: none;
  border-color: var(--ui-border-strong);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-fg) 6%, transparent);
}

.comment-textarea:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.comment-target {
  margin: 0;
  font-size: 11px;
  color: var(--ui-fg-muted);
}

.comment-error {
  margin: 0;
  padding: 8px 10px;
  border: 1px solid #ef4444;
  border-radius: 8px;
  background: color-mix(in srgb, #ef4444 8%, var(--ui-surface));
  color: #ef4444;
  font-size: 12px;
}

.comment-success {
  margin: 0;
  padding: 8px 10px;
  border: 1px solid #10b981;
  border-radius: 8px;
  background: color-mix(in srgb, #10b981 10%, var(--ui-surface));
  color: #10b981;
  font-size: 12px;
}

.comment-submit {
  align-self: flex-end;
  height: 36px;
  padding: 0 18px;
  border: none;
  border-radius: var(--ui-radius-pill);
  background: var(--ui-accent);
  color: #fff;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: opacity 0.15s ease;
}

.comment-submit:hover:not(:disabled) {
  opacity: 0.9;
}

.comment-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 640px) {
  .comment-textarea {
    /* 与查询输入框同口径：移动端 16px 起才不触发缩放 */
    font-size: 16px;
  }

  .comment-submit {
    align-self: stretch;
  }
}

@media (prefers-reduced-motion: reduce) {
  .comment-textarea,
  .comment-submit {
    transition: none;
  }
}
</style>

<style scoped>
/* 弹窗模式：结果卡已是浅底，报告内容、沟通记录与表单退回同层白卡 */
.bounty-lookup.embedded .report-field {
  background: var(--ui-surface);
}

.bounty-lookup.embedded .comment-item {
  background: var(--ui-surface);
}

.bounty-lookup.embedded .comment-form {
  padding: 12px;
  background: var(--ui-surface);
}

.bounty-lookup.embedded .comment-submit {
  align-self: stretch;
}
</style>
