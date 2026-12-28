/**
 * 官网公开侧「开发实时看板」契约与静态兜底快照。
 *
 * 字段严格遵循 T-DevProgressBoard 计划 §3.1 公开载荷白名单；
 * 首屏 SSR 使用 FALLBACK_SNAPSHOT（不含分支名、commit、内部任务号、百分比、ETA），
 * 客户端挂载后由 GET /api/v1/public/dev-board 覆盖。
 */

export type Locale = 'zh' | 'en'
export type CiState = 'success' | 'failure' | 'in_progress'
export type RunConclusion = 'success' | 'failure' | 'superseded'
export type StageWord = '规划中' | '开发中' | '内测 Beta' | '已发布' | '暂停或延期'

export interface ReleaseCard {
  version: string
  publishedAt: string
  channel: string
  ideCompat?: string
  notes: string[]
  marketplaceUrl?: string
  releaseUrl?: string
}

export interface DevelopmentItem {
  topic: string
  stage: string
  summary: string
  window: string
  updatedAt: string
}

export interface RecentRelease {
  version: string
  channel: 'stable' | 'beta'
  publishedAt: string
  summary: string
  notes: string[]
  releaseUrl?: string
  marketplaceUrl?: string
}

export interface LiveStep {
  name: string
  state: 'done' | 'running' | 'pending'
}

export interface LiveRun {
  name: string
  doneJobs: number
  totalJobs: number
  currentStep: {
    name: string
    done: number
    total: number
  }
  elapsedSec: number
  pollingSec: number
  steps?: LiveStep[]
}

export interface CiRun {
  name: string
  conclusion: RunConclusion
  durationSec: number
  createdAt: string
  releaseVersion?: string
}

export interface CiSnapshot {
  state: CiState
  checkedAt: string
  recentRuns: CiRun[]
  liveRun: LiveRun | null
}

/** 需求池聚合数字（仅纯计数，不暴露具体标题） */
export interface FbSummary {
  inProgress: number | null
  shipped30d: number | null
  releaseCount: number | null
}

export interface DevBoardPayload {
  generatedAt: string
  stale: boolean
  latestStable: ReleaseCard | null
  latestBeta: ReleaseCard | null
  inDevelopment: DevelopmentItem[]
  recentReleases: RecentRelease[]
  ci: CiSnapshot
  fbSummary: FbSummary | null
}

const MARKETPLACE_URL = 'https://plugins.jetbrains.com/plugin/33633-mybatis-sql-visualizer'
const RELEASE_TAG_BASE = 'https://github.com/SongRenShuo/mybatis-plus-sql-visualizer/releases/tag/'

/** 静态兜底快照：对齐效果预览「官网公开侧」首屏，仅含可公开字段 */
export const FALLBACK_SNAPSHOT: DevBoardPayload = {
  generatedAt: '2026-12-28T09:25:00Z',
  stale: false,
  latestStable: {
    version: '2026.12.28',
    publishedAt: '2026-12-28T08:00:00Z',
    channel: 'stable',
    ideCompat: '243-263',
    notes: [
      '调用处跳转与预览图标新增默认关闭开关，Service 调 Mapper 接口方法行直达 XML 语句 id',
      '安全与更新完整性加固：agent token 握手、MCP 可执行注释拒收、报告转义、sha256 与 Ed25519 签名校验',
      'MCP 覆盖度字段与 LightEdit 注册等 15 项用户可感改进（新功能 2 / 修复 13）'
    ],
    marketplaceUrl: MARKETPLACE_URL,
    releaseUrl: RELEASE_TAG_BASE + '2026.12.28'
  },
  latestBeta: {
    version: '2026.12.28-beta.2',
    publishedAt: '2026-12-28T08:20:00Z',
    channel: 'beta',
    notes: ['正式版发布前的最后一轮内测验证：调用处跳转图标退出竞品共存让位门'],
    releaseUrl: RELEASE_TAG_BASE + '2026.12.28-beta.2'
  },
  inDevelopment: [
    {
      topic: '其他 ORM 支持第二批',
      stage: '规划中',
      summary: 'jOOQ / Jimmer / Fluent MyBatis / dbVisitor 调研矩阵已备',
      window: '暂无 ETA',
      updatedAt: '2026-12-20T08:00:00Z'
    },
    {
      topic: 'JPA 派生查询长尾形态',
      stage: '规划中',
      summary: '剩余派生查询形态零星收尾',
      window: '暂无 ETA',
      updatedAt: '2026-12-26T08:00:00Z'
    },
    {
      topic: '大型 Wrapper 链解析性能',
      stage: '规划中',
      summary: '长链解析与日志渲染持续性能优化，无专项里程碑',
      window: '暂无 ETA',
      updatedAt: '2026-12-18T08:00:00Z'
    },
    {
      topic: '控制台日志捕获机制吸收与跨版本兼容',
      stage: '规划中',
      summary: '已立项、未开工；仅控制台 API 面取证与跨版本台账已闭环',
      window: '暂无 ETA',
      updatedAt: '2026-12-28T08:00:00Z'
    },
    {
      topic: 'MPJ fill 关联填充两段式渲染（5 形态）',
      stage: '已发布',
      summary: '主查询 + 关联表 IN 附加查询与内存回填',
      window: '暂无 ETA',
      updatedAt: '2026-11-13T08:00:00Z'
    },
    {
      topic: 'MyBatis-Flex 支持',
      stage: '暂停或延期',
      summary: '调研结论为暂缓、不立项；满足重启条件后再评估',
      window: '暂无 ETA',
      updatedAt: '2026-12-10T08:00:00Z'
    }
  ],
  recentReleases: [
    {
      version: '2026.12.28',
      channel: 'stable',
      publishedAt: '2026-12-28T08:00:00Z',
      summary: '调用处跳转与预览图标新增默认关闭开关；安全与更新完整性加固；MCP 覆盖度字段与 LightEdit 注册等 15 项用户可感改进（新功能 2 / 修复 13）',
      notes: [
        '调用处跳转与预览图标新增默认关闭开关，Service 调 Mapper 接口方法行直达 XML 语句 id',
        '安全与更新完整性加固：agent token 握手、MCP 可执行注释拒收、报告转义、sha256 与 Ed25519 签名校验',
        'MCP 覆盖度字段与 LightEdit 注册等 15 项用户可感改进（新功能 2 / 修复 13）'
      ],
      releaseUrl: RELEASE_TAG_BASE + '2026.12.28'
    },
    {
      version: '2026.12.28-beta.2',
      channel: 'beta',
      publishedAt: '2026-12-28T08:20:00Z',
      summary: '正式版发布前的最后一轮内测验证：调用处跳转图标退出竞品共存让位门',
      notes: ['正式版发布前的最后一轮内测验证：调用处跳转图标退出竞品共存让位门'],
      releaseUrl: RELEASE_TAG_BASE + '2026.12.28-beta.2'
    },
    {
      version: '2026.12.28-beta.1',
      channel: 'beta',
      publishedAt: '2026-12-28T06:40:00Z',
      summary: '调用处跳转与预览图标及安全红队加固首批内测验证',
      notes: ['调用处跳转与预览图标及安全红队加固首批内测验证'],
      releaseUrl: RELEASE_TAG_BASE + '2026.12.28-beta.1'
    }
  ],
  ci: {
    state: 'in_progress',
    checkedAt: '2026-12-28T09:25:00Z',
    recentRuns: [
      {
        name: '插件 CI（release）',
        conclusion: 'success',
        durationSec: 672,
        createdAt: '2026-12-28T08:43:00Z',
        releaseVersion: '2026.12.28'
      },
      {
        name: '推送测试（自动）',
        conclusion: 'success',
        durationSec: 660,
        createdAt: '2026-12-28T09:00:00Z'
      },
      {
        name: '推送测试（自动）',
        conclusion: 'superseded',
        durationSec: 0,
        createdAt: '2026-12-28T08:10:00Z'
      }
    ],
    liveRun: {
      name: '插件 CI（gate）',
      doneJobs: 8,
      totalJobs: 18,
      currentStep: { name: 'agent 子项目测试', done: 3, total: 13 },
      elapsedSec: 252,
      pollingSec: 15,
      steps: [
        { name: '检出目标分支', state: 'done' },
        { name: '安装 JDK 17', state: 'done' },
        { name: '配置 Gradle 缓存', state: 'done' },
        { name: 'agent 子项目测试', state: 'running' },
        { name: 'agenttest 汇总', state: 'pending' }
      ]
    }
  },
  fbSummary: null
}

// ---------- 防御性白名单归一化（接口多给/少给字段都不崩，且绝不透传敏感字段） ----------

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback)
const num = (v: unknown, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback
const bool = (v: unknown, fallback = false): boolean => (typeof v === 'boolean' ? v : fallback)
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const strList = (v: unknown): string[] => arr(v).filter((s): s is string => typeof s === 'string' && s.trim() !== '').slice(0, 20)

const HTML_TAG_RE = /<[^>]*>/g
const NOISE_RE = /^(本版变更|更新日志|变更记录|版本说明|release notes?|changelog|changes?)[:：\s]*$/i

/** 清掉上游 HTML 摘要残片与实体，绝不把标签文本渲染到页面上 */
export function cleanText(raw: string): string {
  if (!raw) return ''
  return raw
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(HTML_TAG_RE, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-•*·]+|[\s\-•*·]+$/g, '')
    .trim()
}

/** 最多取 2 条真实变更要点；兼容 "<ul><li>...</li>" 旧摘要与纯文本数组 */
function cleanPoints(raw: unknown): string[] {
  const out: string[] = []
  for (const entry of arr(raw)) {
    if (typeof entry !== 'string') continue
    const pieces = /<li/i.test(entry) ? entry.split(/<li[^>]*>/i) : [entry]
    for (const piece of pieces) {
      const line = cleanText(piece)
      if (!line || NOISE_RE.test(line)) continue
      if (!out.includes(line)) out.push(line)
      if (out.length >= 2) return out
    }
  }
  return out
}

function positiveInt(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null
}

function pickCount(o: Record<string, unknown>, keys: readonly string[]): number | null {
  for (const k of keys) {
    const n = positiveInt(o[k])
    if (n !== null) return n
  }
  return null
}

/**
 * 需求池聚合摘要：兼容多种上游字段名与数组长度计数；
 * 字段缺失返回 null，前端隐藏整块或只渲染存在的聚合项，不编造数字。
 */
function normalizeFbSummary(raw: unknown): FbSummary | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const o = raw as Record<string, unknown>
  const inProgress = pickCount(o, ['inProgress', 'inProgressCount', 'processing', 'active'])
  const shipped30d = pickCount(o, ['shipped30d', 'shippedLogs30d', 'delivered30d', 'completed30d', 'shipped', 'delivered'])
  let releaseCount = pickCount(o, ['releaseCount', 'releases30d', 'shippedReleases', 'publishedVersions'])
  if (releaseCount === null) {
    const versions = o.releaseVersions
    if (Array.isArray(versions)) releaseCount = versions.length
    else releaseCount = pickCount(o, ['releaseVersionsCount'])
  }
  if (inProgress === null && shipped30d === null && releaseCount === null) return null
  return { inProgress, shipped30d, releaseCount }
}

/** 只放行站内路径与本域/官方 https 链接，杜绝 javascript: 等注入 */
export function safeHref(value: unknown): string {
  const raw = str(value).trim()
  if (!raw) return ''
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:') return ''
    return url.href
  } catch {
    return ''
  }
}

function normalizeReleaseCard(raw: unknown): ReleaseCard | null {
  const o = obj(raw)
  if (!str(o.version).trim()) return null
  return {
    version: str(o.version),
    publishedAt: str(o.publishedAt),
    channel: str(o.channel),
    ideCompat: cleanText(str(o.ideCompat)) || undefined,
    notes: cleanPoints(o.notes),
    marketplaceUrl: safeHref(o.marketplaceUrl) || undefined,
    releaseUrl: safeHref(o.releaseUrl) || undefined
  }
}

const STAGES: readonly string[] = ['规划中', '开发中', '内测 Beta', '已发布', '暂停或延期']

function normalizeDevelopment(raw: unknown): DevelopmentItem[] {
  return arr(raw)
    .slice(0, 30)
    .map((item) => {
      const o = obj(item)
      return {
        topic: str(o.topic),
        stage: STAGES.includes(str(o.stage)) ? str(o.stage) : '规划中',
        summary: str(o.summary),
        window: str(o.window) || '暂无 ETA',
        updatedAt: str(o.updatedAt)
      }
    })
    .filter((item) => item.topic.trim() !== '')
}

function normalizeRecentReleases(raw: unknown): RecentRelease[] {
  return arr(raw)
    .slice(0, 12)
    .map((item) => {
      const o = obj(item)
      const notes = cleanPoints(o.notes)
      const summary = cleanText(str(o.summary))
      const extras = summary && !notes.some((n) => n.includes(summary)) ? cleanPoints([summary]) : []
      return {
        version: str(o.version),
        channel: str(o.channel) === 'beta' ? 'beta' : 'stable',
        publishedAt: str(o.publishedAt),
        summary,
        notes: [...notes, ...extras].slice(0, 2),
        releaseUrl: safeHref(o.releaseUrl) || undefined,
        marketplaceUrl: safeHref(o.marketplaceUrl) || undefined
      }
    })
    .filter((item) => item.version.trim() !== '')
}

const CI_STATES: readonly CiState[] = ['success', 'failure', 'in_progress']
const CONCLUSIONS: readonly RunConclusion[] = ['success', 'failure', 'superseded']

function normalizeLiveRun(raw: unknown): LiveRun | null {
  const o = obj(raw)
  if (!str(o.name).trim()) return null
  const step = obj(o.currentStep)
  const rawSteps = arr(o.steps)
    .map((s) => {
      const so = obj(s)
      const state = so.state
      return {
        name: str(so.name),
        state: (state === 'done' || state === 'running' || state === 'pending' ? state : 'pending') as LiveStep['state']
      }
    })
    .filter((s) => s.name.trim() !== '')
  return {
    name: str(o.name),
    doneJobs: num(o.doneJobs),
    totalJobs: num(o.totalJobs),
    currentStep: {
      name: str(step.name),
      done: num(step.done),
      total: num(step.total)
    },
    elapsedSec: num(o.elapsedSec),
    pollingSec: num(o.pollingSec, 15) || 15,
    steps: rawSteps.length ? rawSteps.slice(0, 12) : undefined
  }
}

function normalizeCi(raw: unknown): CiSnapshot {
  const o = obj(raw)
  return {
    state: CI_STATES.includes(str(o.state) as CiState) ? (str(o.state) as CiState) : 'success',
    checkedAt: str(o.checkedAt),
    recentRuns: arr(o.recentRuns)
      .slice(0, 8)
      .map((item) => {
        const ro = obj(item)
        return {
          name: str(ro.name),
          conclusion: CONCLUSIONS.includes(str(ro.conclusion) as RunConclusion)
            ? (str(ro.conclusion) as RunConclusion)
            : 'superseded',
          durationSec: num(ro.durationSec),
          createdAt: str(ro.createdAt),
          releaseVersion: str(ro.releaseVersion) || undefined
        }
      })
      .filter((run) => run.name.trim() !== ''),
    liveRun: normalizeLiveRun(o.liveRun)
  }
}

export function normalizeDevBoard(raw: unknown): DevBoardPayload {
  const o = obj(raw)
  const ci = normalizeCi(o.ci)
  return {
    generatedAt: str(o.generatedAt),
    stale: bool(o.stale),
    latestStable: normalizeReleaseCard(o.latestStable),
    latestBeta: normalizeReleaseCard(o.latestBeta),
    inDevelopment: normalizeDevelopment(o.inDevelopment),
    recentReleases: normalizeRecentReleases(o.recentReleases),
    ci,
    fbSummary: normalizeFbSummary(o.fbSummary)
  }
}

// ---------- 展示工具 ----------

export function formatDateTime(iso: string, locale: Locale): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  // 固定 UTC+8 展示，避免 SSR 构建机与客户端时区不同导致水合不一致
  const local = new Date(d.getTime() + 8 * 3600_000)
  const pad = (n: number) => String(n).padStart(2, '0')
  const date = `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`
  const time = `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`
  return `${date} ${time}`
}

export function formatShortDateTime(iso: string, locale: Locale): string {
  if (!iso) return '—'
  const full = formatDateTime(iso, locale)
  return full.length >= 10 ? full.slice(5) : full
}

export function formatDuration(sec: number, locale: Locale): string {
  if (!sec || sec <= 0) return ''
  if (sec < 60) return locale === 'en' ? `${sec}s` : `${sec} 秒`
  const m = Math.floor(sec / 60)
  const s = sec % 60
  if (!s) return locale === 'en' ? `${m}m` : `${m} 分钟`
  return locale === 'en' ? `${m}m${s}s` : `${m} 分 ${s} 秒`
}

const DAY_MS = 86_400_000
const BEIJING_OFFSET_MS = 8 * 3600_000

/** UTC ISO → 北京时间绝对日期 YYYY-MM-DD（SSR 与客户端一致） */
export function formatBeijingDate(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const local = new Date(d.getTime() + BEIJING_OFFSET_MS)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`
}

/** 相对天数（按北京日历日），用于版本发布日期旁标注 */
export function formatRelativeDays(iso: string, nowMs: number, locale: Locale): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const diff = Math.floor((nowMs + BEIJING_OFFSET_MS) / DAY_MS) - Math.floor((d.getTime() + BEIJING_OFFSET_MS) / DAY_MS)
  if (diff <= 0) return locale === 'en' ? 'today' : '今天'
  if (diff === 1) return locale === 'en' ? '1 day ago' : '1 天前'
  return locale === 'en' ? `${diff} days ago` : `${diff} 天前`
}

/** 相对时间（秒/分/小时/天），每 10 秒由客户端重算 */
export function formatRelative(iso: string, nowMs: number, locale: Locale): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const sec = Math.max(0, Math.floor((nowMs - d.getTime()) / 1000))
  if (sec < 5) return locale === 'en' ? 'just now' : '刚刚'
  if (sec < 60) return locale === 'en' ? `${sec}s ago` : `${sec} 秒前`
  const min = Math.floor(sec / 60)
  if (min < 60) return locale === 'en' ? `${min}m ago` : `${min} 分钟前`
  const hour = Math.floor(min / 60)
  if (hour < 24) return locale === 'en' ? `${hour}h ago` : `${hour} 小时前`
  const day = Math.floor(hour / 24)
  return locale === 'en' ? `${day}d ago` : `${day} 天前`
}

/** 版本发布流行：纯 recentReleases，按时间倒序，同批 summary 收敛为中性文案 */
export interface ReleaseFlowRow {
  version: string
  channel: 'stable' | 'beta'
  publishedAt: string
  points: string[]
  sameNotesAs: string
  featured: boolean
}

export function buildReleaseFlowRows(releases: RecentRelease[], latestStable: ReleaseCard | null): ReleaseFlowRow[] {
  const sorted = [...releases]
    .filter((r) => r.publishedAt && !Number.isNaN(Date.parse(r.publishedAt)))
    .sort((a, b) => {
      const baseA = a.version.split('-')[0]
      const baseB = b.version.split('-')[0]
      // 同批版本正式版在前，避免上游时间抖动把正式版压到内测之后
      if (baseA === baseB && a.channel !== b.channel) return a.channel === 'stable' ? -1 : 1
      return Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
    })

  const rows: ReleaseFlowRow[] = []
  let prevSummary = ''
  let distinctVersion = ''
  for (const rel of sorted) {
    const summaryKey = cleanText(rel.summary)
    const isDup = Boolean(summaryKey) && summaryKey === prevSummary && Boolean(distinctVersion)
    if (!isDup) distinctVersion = rel.version
    const sourceNotes = latestStable && rel.version === latestStable.version ? latestStable.notes : rel.notes
    const points = isDup ? [] : sourceNotes.filter(Boolean).slice(0, 2)
    rows.push({
      version: rel.version,
      channel: rel.channel,
      publishedAt: rel.publishedAt,
      points,
      sameNotesAs: isDup ? distinctVersion : '',
      featured: rel.channel === 'stable' && Boolean(latestStable && rel.version === latestStable.version)
    })
    if (summaryKey) prevSummary = summaryKey
  }
  return rows
}

export function sameNotesText(version: string, locale: Locale): string {
  return `${t('releaseFlowSameNotesPrefix', locale)}${version}${t('releaseFlowSameNotesSuffix', locale)}`
}

// ---------- 中英文案 ----------

const MESSAGES = {
  zh: {
    heroEyebrow: '官网公开侧 · 开发进展',
    title: '开发实时看板',
    lead: '看得到正在做什么、发到哪个版本、内测版走到哪一步。数据来自真实的版本发布与构建检查，每 5 分钟同步一次。',
    changelogLink: '更新日志',
    feedbackLink: '需求池',
    disclaimerTitle: '路线图仅供参考，不构成发布承诺。',
    disclaimerBody: '阶段用「规划中 / 开发中 / 内测 Beta / 已发布 / 暂停或延期」表达，不提供完成百分比或精确发布日期；时间窗为估算，可能调整。',
    staleTitle: '数据陈旧 / 暂不可用',
    staleUpstream: '上游采集暂未产出最新快照，当前展示上次采样结果。',
    staleNetwork: '实时接口请求失败或超时，当前展示上次采样快照。',
    lastSampled: '上次采样时刻',
    latestStable: '最新正式版',
    latestBeta: '当前内测版',
    inProgressDirections: '正在推进的方向',
    stageWords: '阶段词',
    itemsUnit: '项',
    stableBadge: 'stable',
    betaBadge: 'beta',
    releasedAt: '发布于',
    ideCompat: '兼容 IDEA',
    betaHint: '预发布，稳定性不保证',
    stageDev: '开发中',
    stagePlan: '规划中',
    stagePause: '暂停或延期',
    ciTitle: '构建与检查（CI）',
    ciMeta: '来源 GitHub Actions · 认证代理，每 5 分钟同步',
    ciPassed: '最近构建通过',
    ciFailed: '最近构建失败',
    ciRunning: '构建运行中',
    ciSummaryFallback: '最近检查',
    ciSuccess: '成功',
    ciFailure: '失败',
    ciSuperseded: '已由新提交取代',
    ciSupersededHint: '并发组取消，非失败',
    ciCorresponding: '对应',
    ciLiveTitle: '运行中形态',
    ciLiveJobs: '作业完成',
    ciLiveStep: '当前',
    ciLiveElapsed: '已用',
    ciLivePolling: '运行中每 15s 自动刷新',
    ciLiveProgress: '运行进度',
    ciDotsLabel: '最近 5 次结果',
    ciLegendSuccess: '成功',
    ciLegendFailure: '失败',
    ciLegendSuperseded: '取代',
    ciNote: 'CI 通过只代表自动检查通过，实际 IDE 运行时行为以真机验收为准；运行中步骤自绘，不嵌入 GitHub 页面或外链徽章。',
    releasesTitle: '版本发布流',
    releasesMeta: '正式版与内测版分轨展示 · 来源 GitHub Releases / JetBrains Marketplace',
    stableRelease: '正式版',
    betaRelease: '内测 Beta',
    releaseLink: '更新日志 →',
    betaLink: '查看内测说明 →',
    devTitle: '当前在研',
    devMeta: '经审核的公开主题 · 阶段词表达，不含精确排期',
    noEta: '暂无 ETA',
    lastUpdated: '最近更新',
    syncNormal: '数据同步正常',
    syncStale: '数据陈旧 / 暂不可用',
    syncCache: '缓存 5 分钟',
    ciChecked: 'CI 最近检查',
    roadmapLink: '开发路线',
    roadmapPrefix: '想看完整能力清单请前往',
    syncRelative: '上次采样',
    syncInterval: '每 5 分钟同步',
    syncRunning: '运行中 15s',
    syncIdle: '常规 300s',
    syncStaleAt: '上次采样时刻',
    betaLeads: '内测领先',
    releasedBadge: '随版本发布',
    fbTitle: '需求池联动',
    fbInProgress: '需求池处理中',
    fbDelivered: '近 30 天交付',
    fbReleases: '已发版本',
    fbCountUnit: '条',
    fbVersionUnit: '个',
    fbLink: '去需求池',
    releaseFlowTime: '时间',
    releaseFlowVersion: '版本',
    releaseFlowPoints: '变更要点',
    releaseFlowBeijing: '北京时间',
    releaseFlowLatest: '最新',
    releaseFlowSameNotesPrefix: '与 ',
    releaseFlowSameNotesSuffix: ' 同批变更要点',
    releaseFlowFoot: 'CI 构建状态已在上方的「构建与检查」区块展示，此处只保留版本发布事实',
    footerLinks: '相关页面',
    empty: '暂无数据'
  },
  en: {
    heroEyebrow: 'Public Dev Board · Live Progress',
    title: 'Dev Board',
    lead: 'See what is being built, which version shipped, and how the beta is progressing. Data comes from real release and build-check records, synced every 5 minutes.',
    changelogLink: 'Changelog',
    feedbackLink: 'Feedback Pool',
    disclaimerTitle: 'The roadmap is informational only and is not a release commitment.',
    disclaimerBody: 'Stages use words only — Planning / In Development / Beta / Released / Paused or Delayed. No completion percentages or exact release dates; time windows are estimates and may change.',
    staleTitle: 'Stale / temporarily unavailable data',
    staleUpstream: 'Upstream collection has not produced a newer snapshot; showing the last sampled result.',
    staleNetwork: 'Live API request failed or timed out; showing the last sampled snapshot.',
    lastSampled: 'Last sampled',
    latestStable: 'Latest Stable',
    latestBeta: 'Current Beta',
    inProgressDirections: 'Directions in Progress',
    stageWords: 'Stage words',
    itemsUnit: 'items',
    stableBadge: 'stable',
    betaBadge: 'beta',
    releasedAt: 'Released',
    ideCompat: 'IDEA compatibility',
    betaHint: 'Prerelease, stability not guaranteed',
    stageDev: 'In Development',
    stagePlan: 'Planning',
    stagePause: 'Paused or Delayed',
    ciTitle: 'Builds & Checks (CI)',
    ciMeta: 'Source: GitHub Actions via authenticated proxy, synced every 5 minutes',
    ciPassed: 'Latest build passed',
    ciFailed: 'Latest build failed',
    ciRunning: 'Build in progress',
    ciSummaryFallback: 'Latest check',
    ciSuccess: 'Success',
    ciFailure: 'Failed',
    ciSuperseded: 'Superseded by newer commit',
    ciSupersededHint: 'Cancelled by concurrency group, not a failure',
    ciCorresponding: 'for',
    ciLiveTitle: 'Live run',
    ciLiveJobs: 'jobs done',
    ciLiveStep: 'Current',
    ciLiveElapsed: 'Elapsed',
    ciLivePolling: 'Auto-refresh every 15s while running',
    ciLiveProgress: 'Progress',
    ciDotsLabel: 'Last 5 results',
    ciLegendSuccess: 'Success',
    ciLegendFailure: 'Failed',
    ciLegendSuperseded: 'Superseded',
    ciNote: 'Passing CI only means automated checks passed; actual IDE runtime behavior is verified on real machines. Live steps are drawn locally — no GitHub iframe or external CI badge images.',
    releasesTitle: 'Release Stream',
    releasesMeta: 'Stable and beta tracks · Source: GitHub Releases / JetBrains Marketplace',
    stableRelease: 'Stable',
    betaRelease: 'Beta',
    releaseLink: 'Changelog →',
    betaLink: 'Beta notes →',
    devTitle: 'In Development',
    devMeta: 'Reviewed public topics · Stage words only, no exact schedule',
    noEta: 'No ETA',
    lastUpdated: 'Updated',
    syncNormal: 'Sync healthy',
    syncStale: 'Stale / temporarily unavailable',
    syncCache: '5-minute cache',
    ciChecked: 'Latest CI check',
    roadmapLink: 'Roadmap',
    roadmapPrefix: 'For the full capability list, see the',
    syncRelative: 'Last sampled',
    syncInterval: '5-minute sync',
    syncRunning: '15s while running',
    syncIdle: '300s regular',
    syncStaleAt: 'Last sampled at',
    betaLeads: 'Beta ahead',
    releasedBadge: 'Shipped with release',
    fbTitle: 'Feedback pool',
    fbInProgress: 'in progress',
    fbDelivered: 'shipped in 30d',
    fbReleases: 'releases',
    fbCountUnit: 'items',
    fbVersionUnit: 'versions',
    fbLink: 'Open pool',
    releaseFlowTime: 'Time',
    releaseFlowVersion: 'Version',
    releaseFlowPoints: 'Highlights',
    releaseFlowBeijing: 'Beijing time',
    releaseFlowLatest: 'Latest',
    releaseFlowSameNotesPrefix: 'Same release notes as ',
    releaseFlowSameNotesSuffix: '',
    releaseFlowFoot: 'CI build status is shown above in the "Builds & Checks (CI)" section; only release facts are kept here',
    footerLinks: 'Related',
    empty: 'No data yet'
  }
} as const

export type MessageKey = keyof typeof MESSAGES.zh

export function t(key: MessageKey, locale: Locale): string {
  return MESSAGES[locale][key] ?? MESSAGES.zh[key]
}

/** 阶段词 → 徽章样式类 / 双语显示名 */
export function stageMeta(stage: string, locale: Locale): { cls: string; label: string } {
  if (stage === '开发中') return { cls: 'dev', label: t('stageDev', locale) }
  if (stage === '规划中') return { cls: 'plan', label: t('stagePlan', locale) }
  if (stage === '暂停或延期') return { cls: 'pause', label: t('stagePause', locale) }
  if (stage === '内测 Beta') return { cls: 'beta', label: t('betaRelease', locale) }
  if (stage === '已发布') return { cls: 'stable', label: t('stableRelease', locale) }
  return { cls: 'plan', label: stage }
}
