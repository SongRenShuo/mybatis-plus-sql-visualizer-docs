<template>
  <div v-if="loading" class="loading">加载中...</div>

  <div v-else-if="error" class="error">{{ error }}</div>

  <div v-else-if="post" class="feedback-detail">
    <!-- 详情卡片 -->
    <div class="fd-card fd-header">
      <div class="fd-header-top">
        <button type="button" class="fd-post-no" :title="t('copyPostNo', locale)" @click="copyPostNo">{{ post.postNo }}</button>
        <span v-if="copiedNo" class="fd-copied-tip" role="status">{{ t('copied', locale) }}</span>
        <StatusBadge :status="post.status" :locale="locale" />
        <BountyBadge :has-bounty="post.hasBounty" :bounty-no="post.bountyNo" :locale="locale" />
        <!-- 合并关系：点标签切到目标需求（抽屉形态就地切，独立页走 ?postNo= 深链） -->
        <button
          v-if="post.mergedInto"
          type="button"
          class="fd-merge-tag"
          :title="t('mergedIntoLabel', locale, { n: post.mergedInto })"
          @click="openMergedInto"
        >
          <FbIcon name="merge" :size="13" />{{ t('mergedInto', locale, { n: post.mergedInto }) }}
        </button>
        <span v-if="post.typeLabel" class="fd-type-chip"><FbIcon :name="typeIcon(post.type)" :size="14" /> {{ post.typeLabel }}</span>
        <!-- 发布版本号（管理员维护的 release_version）：仅已完成且有值时展示，与用户填写的插件版本区分 -->
        <span v-if="post.status === 5 && post.releaseVersion" class="fd-release-chip">{{ t('releasedIn', locale, { n: post.releaseVersion }) }}</span>
      </div>
      <h1 class="fd-title">{{ post.title }}</h1>
      <div class="fd-meta">
        <span class="fd-author">{{ post.submitterName || '匿名' }}</span>
        <span class="fd-dot">·</span>
        <span>{{ formatDate(post.createdAt) }}</span>
        <template v-if="post.category">
          <span class="fd-dot">·</span>
          <span class="fd-category">{{ categoryLabel(post.category) }}</span>
        </template>
        <template v-if="post.ideVersion">
          <span class="fd-dot">·</span>
          <span class="fd-env">IDE {{ post.ideVersion }}</span>
        </template>
        <template v-if="post.pluginVersion">
          <span class="fd-dot">·</span>
          <span class="fd-env">插件 {{ post.pluginVersion }}</span>
        </template>
      </div>
      <div class="fd-desc">
        <div class="fd-desc-body" v-html="renderRichText(post.description)"></div>
      </div>
      <div class="fd-vote">
        <VoteButton
          :post-no="post.postNo"
          :count="post.voteCount"
          :has-voted="post.hasVoted"
          :api-base="apiBase"
          @update="onVoteUpdate"
        />
      </div>
    </div>

    <!-- 附件卡片 -->
    <div v-if="post.attachments && post.attachments.length" class="fd-card">
      <h3 class="fd-section-title">{{ t('attachments', locale) }}</h3>
      <div class="fd-att-list">
        <template v-for="att in post.attachments" :key="att.key">
          <!-- 图片走站内灯箱（与管理后台「查看大图」同口径）：<img> 不看 MIME，
               不会再出现「类型不对 → 顶层导航把图片显示成乱码」 -->
          <button
            v-if="isImage(att)"
            type="button"
            class="fd-att is-image fd-att-btn"
            :title="t('viewImage', locale)"
            @click="openLightbox(att.key)"
          >
            <img :src="fileUrl(att.key)" :alt="att.fileName" class="fd-att-thumb" loading="lazy" />
            <span class="fd-att-name">{{ att.fileName }}</span>
            <span class="fd-att-size">{{ formatSize(att.fileSize) }}</span>
          </button>
          <!-- 非图片保持原样：新标签页打开/下载，浏览器按 Content-Disposition 自行处理 -->
          <a v-else :href="fileUrl(att.key)" class="fd-att" target="_blank" rel="noopener">
            <span class="fd-att-icon"><FbIcon name="paperclip" :size="15" /></span>
            <span class="fd-att-name">{{ att.fileName }}</span>
            <span class="fd-att-size">{{ formatSize(att.fileSize) }}</span>
          </a>
        </template>
      </div>
    </div>

    <UiLightbox
      v-if="lightboxIndex !== null"
      :items="lightboxItems"
      :start-index="lightboxIndex"
      :close-label="t('close', locale)"
      @close="lightboxIndex = null"
    />

    <!-- 状态时间线卡片 -->
    <div v-if="post.statusLogs && post.statusLogs.length" class="fd-card">
      <h3 class="fd-section-title">状态历史</h3>
      <div class="fd-timeline">
        <div v-for="(log, i) in post.statusLogs" :key="i" class="fd-tl-item">
          <span class="fd-tl-dot" :style="{ background: statusColor(log.to_status) }"></span>
          <div class="fd-tl-body">
            <span class="fd-tl-status">{{ statusLabel(log.to_status) }}</span>
            <span v-if="log.reason" class="fd-tl-reason">{{ log.reason }}</span>
            <span class="fd-tl-meta">{{ log.operator }} · {{ formatDate(log.created_at) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 评论卡片 -->
    <div class="fd-card">
      <h3 class="fd-section-title">评论 ({{ post.comments?.length || 0 }})</h3>

      <div v-if="post.comments && post.comments.length" class="fd-comments">
        <div v-for="c in post.comments" :key="c.id" class="fd-comment" :class="{ official: c.is_official }">
          <div class="fd-comment-head">
            <span class="fd-comment-author">{{ c.author_name || '匿名' }}</span>
            <span v-if="c.is_official" class="fd-official">官方</span>
            <span class="fd-comment-date">{{ formatDate(c.created_at) }}</span>
          </div>
          <div class="fd-comment-content" v-html="renderRichText(c.content)"></div>
          <!-- 评论图片（2026-12-15 新增）：缩略图点开站内灯箱，点哪张开哪张；
               历史评论无 attachments 字段，commentAtts 已按空数组兜底 -->
          <div v-if="commentAtts(c).length" class="fd-comment-atts">
            <template v-for="att in commentAtts(c)" :key="att.key">
              <button
                v-if="isImage(att)"
                type="button"
                class="fd-comment-att"
                :title="t('viewImage', locale)"
                @click="openCommentLightbox(`c${c.id}`, att.key)"
              >
                <img :src="fileUrl(att.key)" :alt="att.fileName" class="fd-comment-thumb" loading="lazy" />
              </button>
              <!-- 契约只收图片；万一下发非图片，退化成新标签页链接，别静默丢附件 -->
              <a v-else :href="fileUrl(att.key)" class="fd-comment-file" target="_blank" rel="noopener">{{ att.fileName }}</a>
            </template>
          </div>
          <!-- 楼中楼回复（官方回复常挂在这层）：两层结构，回复统一挂在顶层评论下 -->
          <div v-if="c.replies && c.replies.length" class="fd-reply-list">
            <div v-for="r in c.replies" :key="r.id" class="fd-reply">
              <div class="fd-comment-head">
                <span class="fd-comment-author">{{ r.author_name || '匿名' }}</span>
                <span v-if="r.is_official" class="fd-official">官方</span>
                <span class="fd-comment-date">{{ formatDate(r.created_at) }}</span>
              </div>
              <div class="fd-comment-content" v-html="renderRichText(r.content)"></div>
              <div v-if="commentAtts(r).length" class="fd-comment-atts">
                <template v-for="att in commentAtts(r)" :key="att.key">
                  <button
                    v-if="isImage(att)"
                    type="button"
                    class="fd-comment-att"
                    :title="t('viewImage', locale)"
                    @click="openCommentLightbox(`r${r.id}`, att.key)"
                  >
                    <img :src="fileUrl(att.key)" :alt="att.fileName" class="fd-comment-thumb" loading="lazy" />
                  </button>
                  <a v-else :href="fileUrl(att.key)" class="fd-comment-file" target="_blank" rel="noopener">{{ att.fileName }}</a>
                </template>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div v-else class="fd-empty">暂无评论</div>

      <!-- 评论图片灯箱：与帖子附件灯箱分开实例，所有评论图片合成一列（左右可连翻） -->
      <UiLightbox
        v-if="commentLightboxIndex !== null"
        :items="commentLightboxItems"
        :start-index="commentLightboxIndex"
        :close-label="t('close', locale)"
        @close="commentLightboxIndex = null"
      />

      <div class="fd-comment-form">
        <div class="fd-form-row">
          <input v-model="commentName" type="text" :placeholder="t('formName', locale)" class="fd-input fd-input-name" />
          <input v-model="commentEmail" type="email" :placeholder="t('commentEmailPlaceholder', locale)" class="fd-input fd-input-email" />
        </div>
        <textarea v-model="commentContent" placeholder="写下您的评论..." rows="3" class="fd-input fd-textarea"></textarea>

        <!-- 评论图片上传（2026-12-15）：只收图片，选完即传 /feedback/upload，本地 object URL 预览 -->
        <div class="fd-comment-images">
          <input
            ref="commentImageInput"
            type="file"
            multiple
            accept=".png,.jpg,.jpeg,.gif,.webp"
            :aria-label="t('commentImages', locale)"
            class="fd-file-hidden"
            @change="handleCommentImageSelect"
          />
          <button type="button" class="fd-image-picker" @click="commentImageInput?.click()">
            <span class="fd-image-plus">＋</span>{{ t('addImage', locale) }}
          </button>
          <span class="fd-image-hint">{{ t('commentImageHint', locale) }}</span>
          <span v-if="hasUploadingImage" class="fd-image-hint fd-image-wait">{{ t('uploadingImage', locale) }}</span>
          <span v-if="commentImageError" class="fd-form-error">{{ commentImageError }}</span>
          <div v-if="commentImages.length" class="fd-image-list">
            <div v-for="item in commentImages" :key="item.id" class="fd-image-item">
              <img v-if="item.previewUrl" :src="item.previewUrl" :alt="item.fileName" class="fd-image-thumb" loading="lazy" />
              <span v-else class="fd-image-thumb fd-image-thumb-empty"><FbIcon name="paperclip" :size="15" /></span>
              <span class="fd-image-name" :title="item.fileName">{{ item.fileName }}</span>
              <span v-if="item.status === 'uploading'" class="fd-image-status upload">{{ t('uploading', locale) }}</span>
              <span v-else-if="item.status === 'success'" class="fd-image-status ok">{{ formatSize(item.fileSize) }}</span>
              <span v-else class="fd-image-status err">
                {{ item.error || t('uploadFailed', locale) }}
                <button type="button" class="fd-image-retry" @click="uploadCommentImage(item)">{{ t('retry', locale) }}</button>
              </span>
              <button
                type="button"
                class="fd-image-remove"
                :title="t('removeFile', locale)"
                :aria-label="t('removeFile', locale)"
                @click="removeCommentImage(item)"
              >
                ×
              </button>
            </div>
          </div>
        </div>

        <span v-if="commentError" class="fd-form-error">{{ commentError }}</span>
        <button
          class="fd-submit"
          :disabled="!commentContent.trim() || commenting || hasUploadingImage"
          @click="submitComment"
        >
          {{ commenting ? (locale === 'zh' ? '提交中...' : 'Posting...') : (locale === 'zh' ? '发表评论' : 'Post Comment') }}
        </button>
      </div>
    </div>

    <!-- 返回 -->
    <div class="fd-back">
      <a href="#" @click.prevent="$emit('back')">← 返回列表</a>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, markRaw, onMounted, onBeforeUnmount, useAttrs } from 'vue'
import StatusBadge from './StatusBadge.vue'
import BountyBadge from './BountyBadge.vue'
import FbIcon from './FbIcon.vue'
import VoteButton from './VoteButton.vue'
import UiLightbox from '../ui/UiLightbox.vue'
import { t, type Locale, type MessageKey } from './i18n'
import { statusGroup } from './status'
import { formatDateTime } from './dateTime'
import { copyText } from './clipboard'
import { renderRichText } from './richText.mjs'

const props = defineProps<{
  postNo: string
  apiBase: string
  locale?: Locale
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'vote', count: number, hasVoted: boolean): void
  (e: 'commented'): void
  /** 点「已并入 FR-xxxx」：上层（抽屉/页面）据此切到目标需求详情 */
  (e: 'open-post', postNo: string): void
}>()

const locale = props.locale || 'zh'

// 状态颜色直接取四组配色（与看板列头/StatusBadge 同一份）
function statusColor(s: number): string {
  return statusGroup(s).color
}

// 类型 -> FbIcon 图标名
const typeIcons: Record<number, string> = {
  1: 'plus-square', 2: 'bug', 3: 'trending-up', 4: 'help-circle',
}

function typeIcon(type: number): string {
  return typeIcons[type] || ''
}

// 状态历史也走四组标签（库内已收敛为 1/2/5/6，不再有中途态文案）
function statusLabel(s: number): string {
  return t(statusGroup(s).key, locale)
}

function categoryLabel(category: string): string {
  const key = `cat.${category}`
  const label = t(key as MessageKey, locale)
  return label === key ? category : label
}

interface StatusLog {
  from_status: number
  to_status: number
  reason: string | null
  operator: string
  created_at: string
}

interface Comment {
  id: number
  content: string
  author_name: string
  is_official: number
  created_at: string
  /** 评论图片（2026-12-15 新增）；历史评论没有该字段，读时按空数组兜底 */
  attachments?: AttachmentFile[]
  /** 楼中楼回复（公开详情返回嵌套在顶层评论下，两层结构） */
  replies?: Comment[]
}

interface AttachmentFile {
  key: string
  fileName: string
  mimeType: string
  fileSize: number
}

interface Post {
  postNo: string
  title: string
  description: string
  type: number
  typeLabel: string
  status: number
  statusLabel: string
  category: string
  voteCount: number
  commentCount: number
  submitterName: string
  createdAt: string
  updatedAt: string
  /** 环境版本（选填，提交时用户选择或自定义，可空） */
  ideVersion?: string | null
  pluginVersion?: string | null
  /** 发布版本号（后端 release_version，管理员维护；已完成需求随哪个插件版本发布） */
  releaseVersion?: string | null
  tags: Array<{ name: string; color: string }>
  comments: Comment[]
  statusLogs: StatusLog[]
  attachments?: AttachmentFile[]
  hasVoted: boolean
  /** 被并入的目标需求编号（后端 merged_into）；null/缺省表示未合并 */
  mergedInto?: string | null
  /** 是否关联未删 Bug 悬赏（后端白名单，旧后端缺字段按 false 兜底） */
  hasBounty?: boolean
  /** 关联的悬赏编号（仅未删 bb_submissions；旧后端缺字段按 null 兜底） */
  bountyNo?: string | null
}

const loading = ref(true)
const error = ref('')
const post = ref<Post | null>(null)

// 编号复制：就地亮 1.5s「已复制」，不依赖上层 toast
const copiedNo = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | null = null
async function copyPostNo() {
  if (!post.value) return
  const ok = await copyText(post.value.postNo)
  if (!ok) return
  copiedNo.value = true
  if (copiedTimer) clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => { copiedNo.value = false }, 1500)
}
const commentName = ref('')
const commentEmail = ref('')
const commentContent = ref('')
const commentError = ref('')
// 评论提交中：按钮禁用 + 函数入口守卫，防双击产生两条相同评论
const commenting = ref(false)

/* ---- 评论图片上传（2026-12-15）：只收图片，选完即传 /feedback/upload ---- */
const MAX_COMMENT_IMAGES = 3
const MAX_COMMENT_IMAGE_SIZE = 5 * 1024 * 1024 // 5MB

interface CommentImageItem {
  id: string
  _file: File
  key: string
  fileName: string
  mimeType: string
  fileSize: number
  status: 'uploading' | 'success' | 'error'
  error: string
  /** 本地 object URL：评论未落库时 /feedback/files/:key 反查不到关联行会 404，只能先看本地预览 */
  previewUrl: string
}

const commentImages = ref<CommentImageItem[]>([])
const commentImageError = ref('')
const commentImageInput = ref<HTMLInputElement | null>(null)
// 有图片仍在上传：禁用提交按钮并给出提示（否则 attachments 只收成功项，图片会被静默丢弃）
const hasUploadingImage = computed(() => commentImages.value.some((it) => it.status === 'uploading'))
let commentImageUid = 0

onMounted(loadDetail)

function handleCommentImageSelect(e: Event) {
  const input = e.target as HTMLInputElement
  if (!input.files || !input.files.length) return
  commentImageError.value = ''
  const newFiles = Array.from(input.files)

  for (const file of newFiles) {
    if (commentImages.value.length >= MAX_COMMENT_IMAGES) {
      commentImageError.value = t('maxCommentImages', locale)
      break
    }
    if (file.size > MAX_COMMENT_IMAGE_SIZE) {
      commentImageError.value = `${file.name}: ${t('imageTooLarge', locale)}`
      continue
    }
    if (!isAllowedImage(file)) {
      commentImageError.value = `${file.name}: ${t('imageTypeError', locale)}`
      continue
    }
    const item = reactive<CommentImageItem>({
      id: `cmt-img-${Date.now()}-${commentImageUid++}`,
      _file: markRaw(file),
      key: '',
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      fileSize: file.size,
      status: 'uploading',
      error: '',
      previewUrl: '',
    })
    if (typeof URL !== 'undefined' && URL.createObjectURL) {
      item.previewUrl = URL.createObjectURL(file)
    }
    commentImages.value.push(item)
    uploadCommentImage(item)
  }
  // 清空 input：同一张图移除后能再选一次（否则 change 不触发）
  input.value = ''
}

async function uploadCommentImage(item: CommentImageItem) {
  item.status = 'uploading'
  item.error = ''
  try {
    const formData = new FormData()
    formData.append('file', item._file)
    const res = await fetch(`${props.apiBase}/feedback/upload`, { method: 'POST', body: formData })
    const data = await res.json()
    if (data.code === 0) {
      item.key = data.data.key
      item.fileName = data.data.fileName || item.fileName
      item.mimeType = data.data.mimeType || item.mimeType
      item.fileSize = data.data.fileSize ?? item.fileSize
      item.status = 'success'
    } else {
      item.status = 'error'
      // 优先展示后端原因（429 上传过频 / 413 超限 / 415 类型不支持），拿不到再兜底文案
      item.error = data.message || t('uploadFailed', locale)
    }
  } catch (err) {
    item.status = 'error'
    item.error = t('uploadFailed', locale)
    console.error('Comment image upload failed:', err)
  }
}

function removeCommentImage(item: CommentImageItem) {
  const idx = commentImages.value.indexOf(item)
  if (idx > -1) commentImages.value.splice(idx, 1)
  revokeCommentPreview(item)
  if (!commentImages.value.length) commentImageError.value = ''
}

/** 回收单张评论图片占用的 object URL（移除、提交成功清空与组件卸载都要调） */
function revokeCommentPreview(item: CommentImageItem) {
  if (item.previewUrl) {
    URL.revokeObjectURL(item.previewUrl)
    item.previewUrl = ''
  }
}

function clearCommentImages() {
  commentImages.value.forEach(revokeCommentPreview)
  commentImages.value = []
  commentImageError.value = ''
}

onBeforeUnmount(() => {
  commentImages.value.forEach(revokeCommentPreview)
})

/** 只带上传成功的图片（失败/上传中的不发，避免后端拿到空 key） */
function successfulCommentImages() {
  return commentImages.value
    .filter((it) => it.status === 'success' && it.key)
    .map((it) => ({ key: it.key, fileName: it.fileName, mimeType: it.mimeType, fileSize: it.fileSize }))
}

function isAllowedImage(file: File): boolean {
  // 后端白名单只有 png/jpg/jpeg/gif/webp：MIME 像图片但扩展名不在白名单（如 svg）同样拦掉
  const ext = (file.name.split('.').pop() || '').toLowerCase()
  return IMAGE_EXTENSIONS.includes(ext)
}

async function loadDetail() {
  loading.value = true
  error.value = ''
  try {
    const res = await fetch(`${props.apiBase}/feedback/posts/${props.postNo}`)
    const data = await res.json()
    if (data.code === 0) {
      post.value = data.data
    } else {
      error.value = data.message
    }
  } catch (err) {
    error.value = '加载失败'
    console.error(err)
  } finally {
    loading.value = false
  }
}

/**
 * 打开「已并入」的目标需求：
 * 抽屉/页面形态下上层监听 open-post，就地切换（保持抽屉与背景列表，不跳页）；
 * 页面把详情按普通组件挂载时没人监听，则回落到站点既有深链 ?postNo=，行为与邮件里的链接一致。
 */
// 注意 props 是普通对象：直接读 attrs 才能避免解构丢失响应性
const attrs = useAttrs()
const hasOpenPostListener = computed(() => attrs.onOpenPost !== undefined)

function openMergedInto() {
  const target = post.value?.mergedInto
  if (!target) return
  if (hasOpenPostListener) {
    emit('open-post', target)
    return
  }
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  url.searchParams.set('postNo', target)
  window.location.assign(url.toString())
}

function onVoteUpdate(count: number, hasVoted: boolean) {
  if (post.value) {
    post.value.voteCount = count
    post.value.hasVoted = hasVoted
  }
  // 通知抽屉上层定向同步背景列表（抽屉形态下列表常驻，不再靠重挂载刷新）
  emit('vote', count, hasVoted)
}

async function submitComment() {
  if (commenting.value) return
  const content = commentContent.value.trim()
  if (!content) return
  commentError.value = ''

  // 图片还在上传：拦在入口（按钮也已禁用），否则图片会被静默丢弃
  if (hasUploadingImage.value) {
    commentError.value = t('uploadingImage', locale)
    return
  }

  // 后端要求评论内容至少 2 个字符，前端先拦，避免一次无谓请求
  if (content.length < 2) {
    commentError.value = locale === 'zh' ? '评论内容至少 2 个字符' : 'Comment must be at least 2 characters'
    return
  }

  // 邮箱选填，但填了先做轻校验（后端同规则兜底）；留邮箱后官方回复会推送通知
  const email = commentEmail.value.trim()
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    commentError.value = locale === 'zh' ? '邮箱格式不正确，请检查后重试' : 'Invalid email address'
    return
  }

  commenting.value = true
  try {
    const res = await fetch(`${props.apiBase}/feedback/posts/${props.postNo}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content,
        authorName: commentName.value.trim() || undefined,
        authorEmail: email || undefined,
        // 评论图片：只发上传成功的（空数组也算合法，后端按无图处理）
        attachments: successfulCommentImages(),
      }),
    })
    const data = await res.json()
    if (data.code === 0) {
      commentContent.value = ''
      commentError.value = ''
      clearCommentImages() // 提交成功清空已选图片并回收 object URL
      emit('commented') // 上层刷新背景列表的评论数；自己随后 loadDetail 展示新评论
      loadDetail() // Reload to show new comment
    } else {
      commentError.value = data.message || (locale === 'zh' ? '提交失败' : 'Failed')
    }
  } catch (err) {
    commentError.value = locale === 'zh' ? '提交失败，请稍后重试' : 'Failed, please retry'
    console.error('Comment failed:', err)
  } finally {
    commenting.value = false
  }
}

function formatDate(dateStr: string): string {
  // 统一换共享工具：当年 MM-DD HH:mm，跨年带年份（此前只显示日期）
  return formatDateTime(dateStr)
}

const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp']

function fileUrl(key: string): string {
  return `${props.apiBase}/feedback/files/${key}`
}

/* ---- 图片灯箱：只把已加载的图片排进查看器，左右可切换同帖其它图 ---- */
const lightboxIndex = ref<number | null>(null)

const lightboxItems = computed(() => {
  const list = post.value?.attachments || []
  return list.filter((att) => isImage(att)).map((att) => ({ src: fileUrl(att.key), alt: att.fileName }))
})

function openLightbox(key: string) {
  const list = (post.value?.attachments || []).filter((att) => isImage(att))
  const idx = list.findIndex((att) => att.key === key)
  lightboxIndex.value = idx >= 0 ? idx : 0
}

/* ---- 评论图片灯箱：所有评论/回复的图片合成一列（左右可连翻），按「归属 id + key」定位，
       保证点哪张开哪张；历史评论没有 attachments 字段时按空数组兜底 ---- */
const commentLightboxIndex = ref<number | null>(null)

/** 评论/回复上的附件（容错：字段缺失或非数组都按空数组处理） */
function commentAtts(c: Comment): AttachmentFile[] {
  return Array.isArray(c.attachments) ? c.attachments : []
}

const commentImageItems = computed(() => {
  const list: Array<{ uid: string; src: string; alt: string }> = []
  const collect = (ownerId: string, atts: AttachmentFile[]) => {
    for (const att of atts) {
      if (isImage(att)) list.push({ uid: `${ownerId}-${att.key}`, src: fileUrl(att.key), alt: att.fileName })
    }
  }
  for (const c of post.value?.comments || []) {
    collect(`c${c.id}`, commentAtts(c))
    for (const r of c.replies || []) collect(`r${r.id}`, commentAtts(r))
  }
  return list
})

const commentLightboxItems = computed(() =>
  commentImageItems.value.map(({ src, alt }) => ({ src, alt }))
)

function openCommentLightbox(ownerId: string, key: string) {
  const idx = commentImageItems.value.findIndex((it) => it.uid === `${ownerId}-${key}`)
  commentLightboxIndex.value = idx >= 0 ? idx : 0
}

function isImage(att: { fileName: string; mimeType: string }): boolean {
  if (att.mimeType && att.mimeType.startsWith('image/')) return true
  const ext = (att.fileName.split('.').pop() || '').toLowerCase()
  return IMAGE_EXTENSIONS.includes(ext)
}

function formatSize(bytes: number): string {
  if (bytes == null) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
</script>

<style scoped>
.loading,
.error {
  text-align: center;
  padding: 2rem;
  color: var(--vp-c-text-2);
}

.error {
  color: #ef4444;
}

.feedback-detail {
  max-width: 800px;
  margin: 0 auto;
}

.fd-card {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-border);
  border-radius: 12px;
  padding: 1.25rem 1.5rem;
  margin-bottom: 1rem;
}

.fd-header-top {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  flex-wrap: wrap;
}

.fd-post-no {
  border: none;
  padding: 0;
  background: transparent;
  font-family: monospace;
  font-size: 0.8rem;
  color: var(--vp-c-text-3);
  cursor: pointer;
  border-radius: 4px;
  transition: color 0.15s ease;
}

.fd-post-no:hover {
  color: var(--vp-c-brand-1);
}

.fd-post-no:focus-visible {
  outline: none;
  color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 2px var(--vp-c-brand-1);
}

.fd-copied-tip {
  font-size: 0.72rem;
  color: var(--vp-c-brand-1);
}

.fd-type-chip {
  font-size: 0.75rem;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-border);
  border-radius: 9999px;
  padding: 1px 8px;
  white-space: nowrap;
}

/* 发布版本徽章：绿色系，与周报/通知邮件的「已随 vX 发布」同款语义 */
.fd-release-chip {
  font-size: 0.75rem;
  font-weight: 600;
  color: #15803d;
  background-color: #ecfdf3;
  border: 1px solid #bbf7d0;
  border-radius: 9999px;
  padding: 1px 8px;
  white-space: nowrap;
}

/* 合并标签：与类型胶囊同款外壳，强调色只在悬停/聚焦出现 */
.fd-merge-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--vp-c-border);
  border-radius: 9999px;
  padding: 2px 9px;
  background: transparent;
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--vp-c-text-2);
  white-space: nowrap;
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s, background 0.2s;
}

.fd-merge-tag:hover {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.fd-merge-tag:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--vp-c-brand-soft);
}

.fd-title {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0.625rem 0 0.5rem;
  line-height: 1.3;
}

.fd-meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  font-size: 0.8rem;
  color: var(--vp-c-text-3);
}

.fd-author {
  color: var(--vp-c-text-2);
  font-weight: 500;
}

.fd-dot {
  opacity: 0.5;
}

.fd-category {
  padding: 1px 8px;
  border-radius: 4px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 0.75rem;
}

.fd-desc {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--vp-c-border);
}

.fd-desc-body {
  line-height: 1.7;
  color: var(--vp-c-text-1);
  /* 换行由 renderRichText 输出 <br>，这里不能再留 pre-wrap，否则叠成双倍换行 */
  overflow-wrap: anywhere;
}

.fd-desc-body :deep(h3) {
  font-size: 1rem;
  margin: 1rem 0 0.5rem;
}

/* ---- 富文本最小样式（T-CommentLinkRender）：正文 / 评论 / 回复共用同一套渲染器 ---- */
.fd-desc-body :deep(code),
.fd-comment-content :deep(code) {
  padding: 0.1em 0.35em;
  border-radius: 4px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-family: var(--vp-font-family-mono);
  font-size: 0.875em;
}

.fd-desc-body :deep(pre),
.fd-comment-content :deep(pre) {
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

.fd-desc-body :deep(pre code),
.fd-comment-content :deep(pre code) {
  padding: 0;
  border-radius: 0;
  background: none;
  font-size: inherit;
}

.fd-desc-body :deep(a),
.fd-comment-content :deep(a) {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
  text-underline-offset: 2px;
  /* 长 URL 不撑破容器 */
  word-break: break-all;
}

.fd-vote {
  margin-top: 1rem;
}

.fd-section-title {
  font-size: 1rem;
  font-weight: 600;
  margin: 0 0 1rem;
}

/* Attachments */
.fd-att-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.fd-att {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  text-decoration: none;
  transition: border-color 0.2s;
}

.fd-att:hover {
  border-color: var(--vp-c-brand-1);
}

/* 图片附件改成 <button> 后抹掉浏览器默认外观，保留行式排版与 hover 反馈 */
.fd-att-btn {
  width: 100%;
  font: inherit;
  text-align: left;
  cursor: zoom-in;
}

.fd-att-btn:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.fd-att-thumb {
  width: 4rem;
  height: 4rem;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid var(--vp-c-border);
  flex-shrink: 0;
}

.fd-att-icon {
  font-size: 1rem;
}

.fd-att-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.875rem;
}

.fd-att-size {
  margin-left: auto;
  font-size: 0.75rem;
  color: var(--vp-c-text-3);
  white-space: nowrap;
}

/* Timeline */
.fd-timeline {
  position: relative;
  padding-left: 1.25rem;
}

.fd-timeline::before {
  content: '';
  position: absolute;
  left: 4px;
  top: 6px;
  bottom: 6px;
  width: 2px;
  background: var(--vp-c-border);
}

.fd-tl-item {
  position: relative;
  padding-bottom: 1rem;
}

.fd-tl-item:last-child {
  padding-bottom: 0;
}

.fd-tl-dot {
  position: absolute;
  left: -1.25rem;
  top: 4px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid var(--vp-c-bg-soft);
}

.fd-tl-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-left: 0.5rem;
}

.fd-tl-status {
  font-weight: 600;
  font-size: 0.875rem;
}

.fd-tl-reason {
  font-size: 0.8rem;
  color: var(--vp-c-text-2);
}

.fd-tl-meta {
  font-size: 0.75rem;
  color: var(--vp-c-text-3);
}

/* Comments */
.fd-comments {
  margin-bottom: 1rem;
}

.fd-comment {
  padding: 0.875rem 1rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg);
  margin-bottom: 0.625rem;
}

.fd-comment.official {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.fd-comment-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.375rem;
}

.fd-comment-author {
  font-weight: 600;
  font-size: 0.875rem;
}

.fd-official {
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--vp-c-brand-1);
  color: #fff;
  font-size: 0.7rem;
  font-weight: 600;
}

.fd-comment-date {
  font-size: 0.75rem;
  color: var(--vp-c-text-3);
  margin-left: auto;
}

.fd-comment-content {
  font-size: 0.875rem;
  line-height: 1.6;
  /* 换行由 renderRichText 输出 <br>，去掉 pre-wrap 避免双倍换行 */
  overflow-wrap: anywhere;
}

.fd-empty {
  font-size: 0.875rem;
  color: var(--vp-c-text-3);
  margin-bottom: 1rem;
}

.fd-comment-form {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.fd-input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 1rem;
  transition: border-color 0.2s;
}

.fd-input:focus {
  outline: none;
  border-color: var(--vp-c-brand-1);
}

.fd-textarea {
  resize: vertical;
}

.fd-input-name {
  width: 100%;
  max-width: 220px;
}

/* 昵称 + 邮箱同行：邮箱占剩余宽度，窄屏回落纵向 */
.fd-form-row {
  display: flex;
  gap: 0.5rem;
}

.fd-input-email {
  flex: 1;
  min-width: 0;
}

.fd-form-error {
  font-size: 0.8125rem;
  color: #ef4444;
}

/* 楼中楼回复：缩进浅底，与顶层评论区分 */
.fd-reply-list {
  margin-top: 0.5rem;
  padding-left: 1rem;
  border-left: 2px solid var(--vp-c-divider);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.fd-reply {
  padding: 0.25rem 0;
}

/* 评论图片：缩略图横排，点开站内灯箱 */
.fd-comment-atts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.fd-comment-att {
  padding: 0;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  overflow: hidden;
  cursor: zoom-in;
  line-height: 0;
  transition: border-color 0.2s;
}

.fd-comment-att:hover {
  border-color: var(--vp-c-brand-1);
}

.fd-comment-att:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.fd-comment-thumb {
  width: 4.5rem;
  height: 4.5rem;
  object-fit: cover;
  display: block;
}

/* 契约只收图片；非图片降级成文本链接 */
.fd-comment-file {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.625rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 0.8125rem;
  text-decoration: none;
}

.fd-comment-file:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

/* 评论表单里的图片上传 */
.fd-comment-images {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.fd-file-hidden {
  display: none;
}

.fd-image-picker {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.875rem;
  border: 1px dashed var(--vp-c-brand-1);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-brand-1);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
}

.fd-image-picker:hover {
  background: var(--vp-c-brand-soft);
}

.fd-image-plus {
  font-size: 0.95rem;
  line-height: 1;
}

.fd-image-hint {
  font-size: 0.75rem;
  color: var(--vp-c-text-3);
}

/* 上传中提示：与提交按钮禁用同刻出现，说明为什么点不了 */
.fd-image-wait {
  color: var(--vp-c-brand-1);
}

.fd-image-list {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  width: 100%;
}

.fd-image-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.5rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 6px;
  background: var(--vp-c-bg);
  font-size: 0.8rem;
}

.fd-image-thumb {
  width: 44px;
  height: 44px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid var(--vp-c-border);
  background: var(--vp-c-bg-soft);
  flex-shrink: 0;
}

.fd-image-thumb-empty {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--vp-c-text-3);
}

.fd-image-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--vp-c-text-1);
}

.fd-image-status {
  font-size: 0.75rem;
  white-space: nowrap;
}

.fd-image-status.upload {
  color: var(--vp-c-text-3);
}

.fd-image-status.ok {
  color: #10b981;
}

.fd-image-status.err {
  color: #ef4444;
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  white-space: normal;
}

.fd-image-retry {
  border: none;
  background: none;
  padding: 0;
  color: var(--vp-c-brand-1);
  font-size: 0.75rem;
  cursor: pointer;
  text-decoration: underline;
}

.fd-image-remove {
  border: none;
  background: none;
  padding: 0.5rem;
  margin: -0.5rem;
  color: var(--vp-c-text-3);
  font-size: 1rem;
  line-height: 1;
  cursor: pointer;
}

.fd-image-remove:hover {
  color: #ef4444;
}

@media (max-width: 640px) {
  .fd-form-row {
    flex-direction: column;
  }
}

.fd-submit {
  align-self: flex-end;
  padding: 0.5rem 1.5rem;
  border: none;
  border-radius: 8px;
  background: var(--vp-c-brand-1);
  color: #fff;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.2s;
}

.fd-submit:hover:not(:disabled) {
  opacity: 0.9;
}

.fd-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.fd-back {
  margin-top: 1.5rem;
}

.fd-back a {
  color: var(--vp-c-brand-1);
  text-decoration: none;
  font-size: 0.875rem;
}

.fd-back a:hover {
  text-decoration: underline;
}
</style>