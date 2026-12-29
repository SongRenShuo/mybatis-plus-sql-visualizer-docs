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
  state: 'done' | 'in_progress' | 'waiting'
}

/** 后端 lane 契约 PublicCiJob：白名单作业字段，逐字段重建，不透传任何额外属性 */
export type JobState = 'done' | 'in_progress' | 'waiting' | 'failure'
export type JobStepState = 'done' | 'in_progress' | 'waiting'

export interface PublicJobStep {
  name: string
  state: JobStepState
}

export interface PublicCiJob {
  name: string
  state: JobState
  durationSec: number
  stepDone: number
  stepTotal: number
  startedAt?: string
  steps: PublicJobStep[]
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
  jobs?: PublicCiJob[]
}

export interface CiRun {
  name: string
  conclusion: RunConclusion
  durationSec: number
  createdAt: string
  releaseVersion?: string
  jobs?: PublicCiJob[]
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
    publishedAt: '2026-12-28T09:10:00Z',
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
      publishedAt: '2026-12-28T09:10:00Z',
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
        { name: '获取源码', state: 'done' },
        { name: '准备 JDK 环境', state: 'done' },
        { name: '缓存依赖', state: 'done' },
        { name: 'agent 子项目测试', state: 'in_progress' },
        { name: '自动测试', state: 'waiting' }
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
const JOB_STATES: readonly JobState[] = ['done', 'in_progress', 'waiting', 'failure']
const JOB_STEP_STATES: readonly JobStepState[] = ['done', 'in_progress', 'waiting']

function normalizeJobSteps(raw: unknown): PublicJobStep[] {
  return arr(raw)
    .slice(0, 20)
    .map((s) => {
      const so = obj(s)
      const state = so.state
      return {
        name: str(so.name),
        state: JOB_STEP_STATES.includes(state as JobStepState) ? (state as JobStepState) : 'waiting'
      }
    })
    .filter((s) => s.name.trim() !== '')
}

function normalizeJobs(raw: unknown): PublicCiJob[] | undefined {
  const jobs = arr(raw)
    .slice(0, 24)
    .map((j) => {
      const jo = obj(j)
      const state = jo.state
      const startedAt = str(jo.startedAt)
      return {
        name: str(jo.name),
        state: JOB_STATES.includes(state as JobState) ? (state as JobState) : 'waiting',
        durationSec: num(jo.durationSec),
        stepDone: num(jo.stepDone),
        stepTotal: num(jo.stepTotal),
        startedAt: startedAt && !Number.isNaN(Date.parse(startedAt)) ? startedAt : undefined,
        steps: normalizeJobSteps(jo.steps)
      }
    })
    .filter((j) => j.name.trim() !== '')
  return jobs.length ? jobs : undefined
}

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
        state: (state === 'done'
          ? 'done'
          : state === 'in_progress' || state === 'running'
            ? 'in_progress'
            : 'waiting') as LiveStep['state']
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
    steps: rawSteps.length ? rawSteps.slice(0, 8) : undefined,
    jobs: normalizeJobs(o.jobs)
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
          releaseVersion: str(ro.releaseVersion) || undefined,
          jobs: normalizeJobs(ro.jobs)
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

/** 北京时间 HH:MM（与 formatDateTime 同一 UTC+8 口径，SSR/客户端一致） */
export function formatBeijingTime(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const local = new Date(d.getTime() + BEIJING_OFFSET_MS)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`
}

/** 事件时间统一短格式：今天/昨天 HH:MM，更早 MM-DD HH:MM · N 天前；采样点请保留 formatDateTime + UTC+8 */
export function formatEventTime(iso: string, nowMs: number, locale: Locale): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const time = formatBeijingTime(iso)
  const diff = Math.floor((nowMs + BEIJING_OFFSET_MS) / DAY_MS) - Math.floor((d.getTime() + BEIJING_OFFSET_MS) / DAY_MS)
  if (diff <= 0) return locale === 'en' ? `Today ${time}` : `今天 ${time}`
  if (diff === 1) return locale === 'en' ? `Yesterday ${time}` : `昨天 ${time}`
  return `${formatShortDateTime(iso, locale)} · ${formatRelativeDays(iso, nowMs, locale)}`
}

/** 作业行时间：优先真实 startedAt，缺失回落 ci.checkedAt 并在文本/title 标「采样」 */
export interface JobTimeInfo {
  text: string
  title: string
  sampled: boolean
}

export function formatJobTime(job: PublicCiJob, ci: CiSnapshot, clockMs: number, locale: Locale): JobTimeInfo {
  const valid = job.startedAt && !Number.isNaN(Date.parse(job.startedAt))
  const sampled = !valid
  const iso = valid ? (job.startedAt as string) : ci.checkedAt
  const short = formatEventTime(iso, clockMs, locale)
  const full = formatDateTime(iso, locale)
  if (sampled) {
    return {
      text: locale === 'en' ? `${short} · sampled` : `${short} · 采样`,
      title:
        locale === 'en'
          ? `Job start time unavailable; sampled at ${full} UTC+8`
          : `未提供作业开始时间，显示采样时间 ${full} UTC+8`,
      sampled: true
    }
  }
  return {
    text: short,
    title: locale === 'en' ? `Job started ${full} UTC+8` : `作业开始于 ${full} UTC+8`,
    sampled: false
  }
}

/** CI 状态/运行结论 → 中文或英文展示词（不透出 in_progress 等内部枚举） */
export function ciStateText(state: string, locale: Locale): string {
  if (state === 'in_progress') return t('stateRunning', locale)
  if (state === 'success') return t('success', locale)
  if (state === 'failure') return t('failure', locale)
  if (state === 'superseded') return t('superseded', locale)
  return state
}

/** PublicCiJob.state → 中文或英文展示词（不透出内部枚举） */
export function jobStateText(state: JobState, locale: Locale): string {
  if (state === 'done') return t('jobDone', locale)
  if (state === 'failure') return t('failure', locale)
  if (state === 'in_progress') return t('stateRunning', locale)
  return t('stepWaiting', locale)
}

/** 结论堆叠条：按真实 recentRuns 比例分配成功/失败/已被取代宽度，仅用于图形宽度，不展示百分比 */
export function buildConclusionMix(runs: CiRun[]): { success: number; failure: number; superseded: number; total: number } {
  const total = runs.length
  if (!total) return { success: 0, failure: 0, superseded: 0, total: 0 }
  const count = (c: RunConclusion) => runs.filter((r) => r.conclusion === c).length
  return {
    success: (count('success') / total) * 100,
    failure: (count('failure') / total) * 100,
    superseded: (count('superseded') / total) * 100,
    total
  }
}

/** 运行记录抽屉要点：仅由真实 recentRuns 字段计算，无依据时给中性提示，不编造 */
export function runDetailPoints(run: CiRun, ci: CiSnapshot, locale: Locale): string[] {
  const points: string[] = []
  if (run.conclusion === 'success') {
    if (run.releaseVersion) points.push(fmt('runPointPass', locale, run.releaseVersion))
    const runTs = Date.parse(run.createdAt)
    const earlier = ci.recentRuns.filter(
      (other) =>
        other !== run &&
        other.conclusion === 'success' &&
        other.durationSec > 0 &&
        Number.isFinite(Date.parse(other.createdAt)) &&
        Date.parse(other.createdAt) < runTs
    )
    const sameVersion = run.releaseVersion
      ? earlier.find((other) => other.releaseVersion === run.releaseVersion)
      : undefined
    const prev = sameVersion || earlier[0]
    if (prev && run.durationSec > 0) {
      const diff = Math.abs(run.durationSec - prev.durationSec)
      const dur = formatDuration(diff, locale)
      if (diff === 0) points.push(t('runPointSame', locale))
      else if (run.durationSec < prev.durationSec) points.push(fmt('runPointFaster', locale, dur))
      else points.push(fmt('runPointSlower', locale, dur))
    }
  } else if (run.conclusion === 'superseded') {
    points.push(t('runPointSuperseded', locale), t('runPointSupersededNext', locale))
  }
  if (!points.length) points.push(t('runPointNeutral', locale))
  return points.slice(0, 2)
}

/** 构建流水线区块的紧凑真实统计：全部来自 ci.recentRuns 与 ci.liveRun */
export function buildPipelineSummary(ci: CiSnapshot, elapsedSec: number, locale: Locale): { recent: string; live: string } {
  const runs = ci.recentRuns
  const recent = runs.length
    ? [
        fmt('ciSummaryHead', locale, runs.length),
        fmt('ciSummarySuccess', locale, runs.filter((r) => r.conclusion === 'success').length),
        ...(runs.some((r) => r.conclusion === 'superseded')
          ? [fmt('ciSummarySuperseded', locale, runs.filter((r) => r.conclusion === 'superseded').length)]
          : []),
        ...(runs.some((r) => r.conclusion === 'failure')
          ? [fmt('ciSummaryFailure', locale, runs.filter((r) => r.conclusion === 'failure').length)]
          : []),
        ...(() => {
          const durations = runs.map((r) => r.durationSec || 0).filter((s) => s > 0)
          if (!durations.length) return []
          const avg = Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
          return [fmt('ciSummaryAvg', locale, formatDuration(avg, locale))]
        })()
      ].join(' · ')
    : t('empty', locale)
  const live = ci.liveRun
  const liveText = live
    ? [
        fmt('ciSummaryLive', locale, `${live.doneJobs}/${live.totalJobs}`),
        ...(live.currentStep.name
          ? [`${t('current', locale)} ${live.currentStep.name} ${live.currentStep.done}/${live.currentStep.total}`]
          : []),
        `${t('elapsed', locale)} ${formatClock(elapsedSec)}`
      ].join(' · ')
    : ''
  return { recent, live: liveText }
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

/** 要点展示层：按中英文逗号切分，取前两段 ≤22 字短句，不改写接口原文、不透出百分比 */
export function shortSegments(texts: string[], limit = 2, maxLen = 22, truncate = false): string[] {
  const out: string[] = []
  const long: string[] = []
  const clip = (s: string) => `${s.slice(0, maxLen - 1)}…`
  for (const text of texts) {
    if (!text) continue
    for (const piece of text.split(/[,，]/)) {
      const seg = cleanText(piece)
      if (!seg || NOISE_RE.test(seg) || /[0-9]\s*%/.test(seg) || out.includes(seg)) continue
      if (seg.length <= maxLen) {
        out.push(seg)
        if (out.length >= limit) return out
      } else {
        long.push(seg)
        if (truncate && out.length + long.length >= limit) {
          return [...out, ...long.map(clip)].slice(0, limit)
        }
      }
    }
  }
  if (!out.length && long.length) out.push(clip(long[0]))
  return out.slice(0, limit)
}

export function cardShortPoints(card: ReleaseCard | null): string[] {
  return card ? shortSegments(card.notes, 2, 22, true) : []
}

export function itemShortSummary(summary: string): string {
  return shortSegments([summary], 2, 22, false).join(' · ')
}

/** 清掉百分比数字再走白名单短句切分（用于「暂不立项」等含调研比例的原文） */
export function stripPercent(raw: string): string {
  return cleanText(raw)
    .replace(/[0-9]+(?:[.~～-][0-9]+)?\s*%/g, '')
    .replace(/\s*([：，。；、])\s*/g, '$1')
    .replace(/([\u4e00-\u9fa5])\s+([\u4e00-\u9fa5])/g, '$1$2')
    .trim()
}

export function holdSummary(summary: string): string {
  return shortSegments([stripPercent(summary)], 2, 60, true).join(' · ')
}

/** 抽屉要点列表：按逗号切分真实条目，过滤禁用词与百分比 */
export function drawerPoints(texts: string[], limit = 5, maxLen = 120): string[] {
  return shortSegments(texts.map(stripPercent), limit, maxLen, true)
}

/** 运行中秒表 MM:SS（超过 1 小时用 HH:MM:SS） */
export function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0))
  const pad = (n: number) => String(n).padStart(2, '0')
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  return h ? `${pad(h)}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`
}

/** 最近一次通过的检查记录；无通过记录时回落到最近一条 */
export function lastPassRun(ci: CiSnapshot): CiRun | null {
  return ci.recentRuns.find((r) => r.conclusion === 'success') || ci.recentRuns[0] || null
}

export interface PipelineStep {
  name: string
  shortName: string
  state: 'done' | 'now' | 'todo'
  stateLabel: string
}

/** 手机端两字短名映射：白名单原文 → 不折行短名；未命中则原样展示 */
export const STEP_SHORT_NAMES: Record<string, string> = {
  获取源码: '源码',
  '准备 JDK 环境': 'JDK',
  缓存依赖: '缓存',
  自动测试: '测试',
  'agent 子项目测试': '测试',
  构建插件: '构建',
  静态检查: '检查',
  发布构建产物: '发布',
  自动检查: '检查',
  上传构建产物: '上传'
}

export function shortStepName(name: string): string {
  return STEP_SHORT_NAMES[name] || name
}

/** 步骤条完全由 ci.liveRun.steps 驱动；steps 缺失或为空返回空数组（前端隐藏步骤条） */
export function buildPipelineSteps(live: LiveRun | null, locale: Locale = 'zh'): PipelineStep[] {
  if (!live?.steps?.length) return []
  return live.steps.map((step) => {
    const state = step.state === 'done' ? 'done' : step.state === 'in_progress' ? 'now' : 'todo'
    const stateLabel =
      state === 'done'
        ? t('stepDone', locale)
        : state === 'now'
          ? t('stepRunning', locale)
          : t('stepWaiting', locale)
    return { name: step.name, shortName: shortStepName(step.name), state, stateLabel }
  })
}

export interface FlowNode {
  version: string
  channel: 'stable' | 'beta'
  time: string
  role: string
  x: number
  y: number
  labelX: number
  labelY: number
  noteX: number
  noteY: number
  note: string
  bold: boolean
}

export interface ReleaseFlowModel {
  nodes: FlowNode[]
  collapsed: number
  curve: string
  fork: string
  promotionNote: { x: number; y: number; text: string } | null
  forkNote: { x: number; y: number; text: string } | null
}

/** 双轨发布流：按最近同日 recentReleases 动态生成合流曲线（viewBox 980） */
export function buildReleaseFlowModel(releases: RecentRelease[], locale: Locale): ReleaseFlowModel {
  const sorted = releases
    .filter((r) => r.publishedAt && !Number.isNaN(Date.parse(r.publishedAt)))
    .sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt))
  const day = sorted.length ? formatBeijingDate(sorted[sorted.length - 1].publishedAt) : ''
  const sameDay = day ? sorted.filter((r) => formatBeijingDate(r.publishedAt) === day) : []
  const trio = (sameDay.length >= 2 ? sameDay : sorted).slice(-3)
  const collapsed = Math.max(0, sorted.length - trio.length)
  const stableIdx = trio.findIndex((r) => r.channel === 'stable')
  let lastBetaIdx = -1
  for (let i = 0; i < trio.length; i++) {
    if (trio[i].channel === 'beta' && (stableIdx < 0 || i < stableIdx)) lastBetaIdx = i
  }
  const postStableIdx = stableIdx >= 0 ? trio.findIndex((r, i) => i > stableIdx && r.channel === 'beta') : -1
  const xs = trio.length === 3
    ? [230, 520, stableIdx === 2 || postStableIdx < 0 ? 620 : 760]
    : trio.length === 2
      ? [300, 620]
      : trio.length === 1
        ? [620]
        : []
  const roleOf = (r: RecentRelease, i: number): string => {
    if (r.channel === 'stable') return t('flowPromoted', locale)
    return i === lastBetaIdx && stableIdx > i ? t('flowBetaFinal', locale) : t('flowBetaFirst', locale)
  }
  const nodes: FlowNode[] = trio.map((r, i) => {
    const x = xs[i] ?? 620
    const isStable = r.channel === 'stable'
    const beforeStable = stableIdx > i && i === lastBetaIdx
    const time = formatBeijingTime(r.publishedAt)
    const role = roleOf(r, i)
    return {
      version: r.version,
      channel: r.channel,
      time,
      role,
      x,
      y: isStable ? 42 : 142,
      labelX: x,
      labelY: isStable ? 24 : 168,
      noteX: beforeStable ? Math.max(150, x - 50) : isStable ? Math.min(830, x + 140) : x,
      noteY: isStable ? 68 : beforeStable ? 112 : 122,
      note: isStable ? '' : `${time} · ${role}`,
      bold: isStable
    }
  })
  let curve = ''
  let promotionNote: ReleaseFlowModel['promotionNote'] = null
  if (stableIdx >= 0 && lastBetaIdx >= 0 && lastBetaIdx < stableIdx) {
    const x1 = nodes[lastBetaIdx].x
    const x2 = nodes[stableIdx].x
    curve = `M ${x1} 142 C ${x1 + 50} 142, ${x2 - 50} 42, ${x2} 42`
    promotionNote = {
      x: nodes[stableIdx].noteX,
      y: 68,
      text: `${nodes[stableIdx].time} · ${nodes[stableIdx].role}`
    }
  }
  const forkX = stableIdx >= 0 ? nodes[stableIdx].x : nodes.length ? nodes[nodes.length - 1].x : 620
  const forkEndX = postStableIdx >= 0 ? nodes[postStableIdx].x : 950
  const fork = `M ${forkX} 42 C ${forkX + 60} 42, ${Math.max(forkX + 80, forkEndX - 50)} 142, ${forkEndX} 142`
  return {
    nodes,
    collapsed,
    curve,
    fork,
    promotionNote,
    forkNote: postStableIdx < 0 ? { x: 870, y: 166, text: t('flowNextBeta', locale) } : null
  }
}

export interface ReleaseTick {
  version: string
  channel: 'stable' | 'beta'
  publishedAt: string
  time: string
  short: string
  points: string[]
  sameNotesAs: string
  summary: string
  featured: boolean
}

export function shortVersionLabel(version: string): string {
  if (/beta/i.test(version)) {
    const m = version.match(/beta\.?(\d+)/i)
    return `b.${m ? m[1] : ''}`
  }
  return version.replace(/^\d{4}\./, '')
}

/** 全版本刻度带：recentReleases 时间正序（左最早、右最晚），同批 summary 收敛为同批提示 */
export function buildReleaseTicks(
  releases: RecentRelease[],
  latestStable: ReleaseCard | null,
  locale: Locale
): ReleaseTick[] {
  const sorted = [...releases]
    .filter((r) => r.version && r.publishedAt && !Number.isNaN(Date.parse(r.publishedAt)))
    .sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt))
  const keyOf = (r: RecentRelease) => cleanText(r.summary || r.notes.join(', ')).toLowerCase()
  const canonicalByKey = new Map<string, string>()
  for (const r of sorted) {
    const key = keyOf(r)
    if (!key || canonicalByKey.has(key)) continue
    const group = sorted.filter((other) => keyOf(other) === key)
    const canonical = group.find((other) => other.channel === 'stable')?.version || group[0].version
    canonicalByKey.set(key, canonical)
  }
  return sorted.map((r, idx) => {
    const canonical = keyOf(r) ? canonicalByKey.get(keyOf(r)) || '' : ''
    const sameNotesAs = canonical && canonical !== r.version ? canonical : ''
    const source = latestStable && r.version === latestStable.version ? latestStable.notes : r.notes
    const notes = source.length ? source : [r.summary]
    return {
      version: r.version,
      channel: r.channel,
      publishedAt: r.publishedAt,
      time: formatBeijingTime(r.publishedAt),
      short: shortVersionLabel(r.version),
      points: sameNotesAs ? [fmt('sameBatchNotes', locale, sameNotesAs)] : shortSegments(notes, 2, 22, true),
      sameNotesAs,
      summary: cleanText(r.summary || notes.join(', ')),
      featured: idx === sorted.length - 1
    }
  })
}

/** 内测卡与正式版同批 notes 收敛为「与 <version> 同批变更要点」 */
export function betaCardPoints(
  beta: ReleaseCard | null,
  stable: ReleaseCard | null,
  locale: Locale
): string[] {
  if (!beta) return []
  const betaKey = cleanText(beta.notes.join(', ')).toLowerCase()
  const stableKey = stable ? cleanText(stable.notes.join(', ')).toLowerCase() : ''
  if (stable && betaKey && stableKey === betaKey) return [fmt('sameBatchNotes', locale, stable.version)]
  return cardShortPoints(beta)
}

// ---------- 中英文案 ----------

const MESSAGES = {
  zh: {
    titlePrefix: '开发',
    titleAccent: '实时',
    titleSuffix: '看板',
    lead: '看得到正在做什么、发到哪个版本、内测版走到哪一步。',
    live: 'LIVE',
    staleLive: '数据陈旧',
    staleUpstream: '上游未产出新快照',
    staleNetwork: '实时接口请求失败',
    syncedAt: '同步于',
    source: 'SOURCE',
    sourceText: 'GitHub Actions / Releases',
    sync: 'SYNC',
    syncDesc: '5 分钟 · 运行中 15 秒',
    syncStaleAt: '上次采样',
    latestStable: '最新正式版',
    latestBeta: '当前内测版',
    buildChecks: '构建与检查',
    stableBadge: 'STABLE',
    betaBadge: 'BETA',
    ciRunningPill: 'CI RUNNING',
    ciLastPassPill: 'LAST PASS',
    ideCompat: '兼容 IDEA',
    betaHint: '预发布，稳定性不保证',
    lastPass: '最近通过',
    checksUnit: '条检查记录',
    jobsDone: '作业完成',
    current: '当前',
    elapsed: '已用时',
    refresh15: '15s 刷新',
    pass: 'PASS',
    running: 'RUNNING',
    success: '成功',
    failure: '失败',
    superseded: '已被取代',
    pipelineTitle: '构建流水线',
    pipelineIdleLine: '当前无运行中流水线 · 最近检查 {time} · {name}{conclusion}',
    ciMetaRunning: '运行中 · 15 秒刷新',
    ciMetaIdle: '最近检查',
    releasesTitle: '版本发布流',
    releasesMeta: 'STABLE 正式轨 · BETA 内测轨',
    collapsedReleases: '更早 {n} 个版本已收起',
    flowBetaFirst: '首批内测验证',
    flowBetaFinal: '最后一轮内测',
    flowPromoted: '内测转正，正式发布',
    flowNextBeta: '下一轮内测待启',
    stableRelease: '正式发布',
    betaRelease: '内测 Beta',
    devTitle: '当前在研',
    stagePlan: '规划中',
    stageDev: '开发中',
    stageBeta: '内测 Beta',
    stageReleased: '已发布',
    stagePause: '暂停或延期',
    boardEmpty: '暂无',
    releasedShown: '展示 1，另 {n} 条已收起',
    releasedCollapsed: '另 {n} 条已收起',
    pauseShort: '暂停',
    holdTitle: '暂不立项',
    footerDisclaimer: '路线图仅供参考，不构成发布承诺 · 暂无 ETA · CI 通过不代表真机验收',
    sampledAt: '数据取自',
    empty: '暂无数据',
    sameBatchNotes: '与 {n} 同批变更要点',
    releaseTicksMeta: '{n} 个版本，点刻度查看详情',
    drawerPrev: '← 上一个',
    drawerNext: '下一个 →',
    drawerClose: '关闭',
    drawerSampled: 'SAMPLED',
    drawerEndpoint: 'GET /api/v1/public/dev-board',
    drawerLiveTitle: '实时同步状态',
    drawerCiTitle: '构建与检查',
    drawerFooterTitle: '免责说明',
    drawerStageTitle: '阶段说明',
    drawerStepTitle: '流水线',
    drawerRunTitle: '运行记录',
    drawerCiNote: 'CI 通过代表自动检查通过，不代表真机验收，实际 IDE 行为以真机验收为准',
    drawerCiBoost: '运行中自动提频到 15 秒，完成后回落 5 分钟',
    stateRunning: '运行中',
    stepDone: '已完成',
    stepRunning: '运行中',
    stepWaiting: '待执行',
    jobDone: '已完成',
    jobExpand: '展开步骤',
    jobCollapse: '收起步骤',
    jobDetails: '查看详情',
    jobsExpandAll: '展开全部 {n} 个作业',
    jobsCollapseAll: '收起作业',
    runsExpandAll: '展开全部 {n} 条运行记录',
    runsCollapseAll: '收起运行记录',
    drawerJobTitle: '作业',
    drawerJobsSource: 'GitHub Actions jobs.steps（白名单摘要）',
    ciSummaryHead: '最近 {n} 次：',
    ciSummarySuccess: '成功 {n}',
    ciSummarySuperseded: '已被取代 {n}',
    ciSummaryFailure: '失败 {n}',
    ciSummaryAvg: '平均 {n}',
    ciSummaryLive: '运行中 {n} 作业（15s 刷新）',
    runPointPass: '检查通过，关联版本 {n}',
    runPointFaster: '比上一次成功运行快 {n}',
    runPointSlower: '比上一次成功运行慢 {n}',
    runPointSame: '与上一次成功运行耗时相同',
    runPointSuperseded: '并发组被新提交顶掉的旧轮，不是失败',
    runPointSupersededNext: '无需处理，以最新一轮结果为准',
    runPointNeutral: '结论来自 GitHub Actions，非真机验收',
    drawerStagePolicy: '阶段以词表达，不提供百分比与精确 ETA',
    drawerStepSource: 'GitHub Actions jobs.steps（白名单中文摘要）',
    drawerReleaseSource: 'GitHub Releases / Gitee 镜像',
    drawerRoadmapSource: '公开路线图主题',
    drawerTtl: '发布态 300s · 运行中 15s',
    kChannel: 'CHANNEL',
    kPublished: 'PUBLISHED',
    kIdeCompat: 'IDE COMPAT',
    kState: 'STATE',
    kChecked: 'CHECKED',
    kRecent: 'RECENT',
    kJobs: 'JOBS',
    kCurrentStep: 'CURRENT STEP',
    kLastPass: 'LAST PASS',
    kStep: 'STEP',
    kSource: 'SOURCE',
    kName: 'NAME',
    kConclusion: 'CONCLUSION',
    kDuration: 'DURATION',
    kTime: 'TIME',
    kRelease: 'RELEASE',
    kStage: 'STAGE',
    kWindow: 'WINDOW',
    kUpdated: 'UPDATED',
    kItems: 'ITEMS',
    kPolicy: 'POLICY',
    kTtl: 'TTL',
    kLastSampled: 'LAST SAMPLED',
    kStale: 'STALE'
  },
  en: {
    titlePrefix: 'Dev ',
    titleAccent: 'Live',
    titleSuffix: ' Board',
    lead: 'See what is in progress, what shipped, and where the beta stands.',
    live: 'LIVE',
    staleLive: 'STALE DATA',
    staleUpstream: 'No newer upstream snapshot',
    staleNetwork: 'Live API request failed',
    syncedAt: 'Synced',
    source: 'SOURCE',
    sourceText: 'GitHub Actions / Releases',
    sync: 'SYNC',
    syncDesc: '5 min · 15s while running',
    syncStaleAt: 'Last sampled',
    latestStable: 'Latest Stable',
    latestBeta: 'Current Beta',
    buildChecks: 'Builds & Checks',
    stableBadge: 'STABLE',
    betaBadge: 'BETA',
    ciRunningPill: 'CI RUNNING',
    ciLastPassPill: 'LAST PASS',
    ideCompat: 'Requires IDEA',
    betaHint: 'Prerelease, stability not guaranteed',
    lastPass: 'Last pass',
    checksUnit: 'checks',
    jobsDone: 'Jobs complete',
    current: 'Current',
    elapsed: 'Elapsed',
    refresh15: '15s refresh',
    pass: 'PASS',
    running: 'RUNNING',
    success: 'Success',
    failure: 'Failed',
    superseded: 'Superseded',
    pipelineTitle: 'Build Pipeline',
    pipelineIdleLine: 'No pipeline running · Last check {time} · {name} {conclusion}',
    ciMetaRunning: 'Running · 15s refresh',
    ciMetaIdle: 'Last check',
    releasesTitle: 'Release Stream',
    releasesMeta: 'STABLE track · BETA track',
    collapsedReleases: '{n} earlier releases collapsed',
    flowBetaFirst: 'First beta verification',
    flowBetaFinal: 'Final beta verification',
    flowPromoted: 'Beta promoted to stable',
    flowNextBeta: 'Next beta pending',
    stableRelease: 'Stable release',
    betaRelease: 'Beta',
    devTitle: 'In Development',
    stagePlan: 'Planning',
    stageDev: 'In Development',
    stageBeta: 'Beta',
    stageReleased: 'Released',
    stagePause: 'Paused or Delayed',
    boardEmpty: 'None',
    releasedShown: '1 shown, {n} collapsed',
    releasedCollapsed: '{n} collapsed',
    pauseShort: 'Paused',
    holdTitle: 'Not scheduled',
    footerDisclaimer: 'Roadmap is informational only, not a release commitment · No ETA · CI passing does not mean real-machine acceptance',
    sampledAt: 'Sampled',
    empty: 'No data yet',
    sameBatchNotes: 'Same notes as {n}',
    releaseTicksMeta: '{n} releases · click a tick for details',
    drawerPrev: '← Prev',
    drawerNext: 'Next →',
    drawerClose: 'Close',
    drawerSampled: 'SAMPLED',
    drawerEndpoint: 'GET /api/v1/public/dev-board',
    drawerLiveTitle: 'Live sync status',
    drawerCiTitle: 'Builds & Checks',
    drawerFooterTitle: 'Disclaimer',
    drawerStageTitle: 'Stage',
    drawerStepTitle: 'Pipeline',
    drawerRunTitle: 'Run record',
    drawerCiNote: 'CI passing means automated checks passed, not real-machine acceptance; actual IDE behavior requires real-machine acceptance',
    drawerCiBoost: 'Polls every 15s while running, back to 5 min once finished',
    stateRunning: 'Running',
    stepDone: 'Done',
    stepRunning: 'Running',
    stepWaiting: 'Waiting',
    jobDone: 'Completed',
    jobExpand: 'Show steps',
    jobCollapse: 'Hide steps',
    jobDetails: 'Details',
    jobsExpandAll: 'Show all {n} jobs',
    jobsCollapseAll: 'Hide jobs',
    runsExpandAll: 'Show all {n} runs',
    runsCollapseAll: 'Hide runs',
    drawerJobTitle: 'Job',
    drawerJobsSource: 'GitHub Actions jobs.steps (whitelisted summary)',
    ciSummaryHead: 'Last {n} runs:',
    ciSummarySuccess: 'Success {n}',
    ciSummarySuperseded: 'Superseded {n}',
    ciSummaryFailure: 'Failed {n}',
    ciSummaryAvg: 'Avg {n}',
    ciSummaryLive: 'Running {n} jobs (15s refresh)',
    runPointPass: 'Checks passed, linked version {n}',
    runPointFaster: '{n} faster than the previous successful run',
    runPointSlower: '{n} slower than the previous successful run',
    runPointSame: 'Same duration as the previous successful run',
    runPointSuperseded: 'Older run replaced by a newer commit in the concurrency group, not a failure',
    runPointSupersededNext: 'No action needed; follow the latest run',
    runPointNeutral: 'Conclusion comes from GitHub Actions, not real-machine acceptance',
    drawerStagePolicy: 'Stages are words, no percentages or precise ETA',
    drawerStepSource: 'GitHub Actions jobs.steps (whitelisted summaries)',
    drawerReleaseSource: 'GitHub Releases / Gitee mirror',
    drawerRoadmapSource: 'Public roadmap topics',
    drawerTtl: '300s idle · 15s while running',
    kChannel: 'CHANNEL',
    kPublished: 'PUBLISHED',
    kIdeCompat: 'IDE COMPAT',
    kState: 'STATE',
    kChecked: 'CHECKED',
    kRecent: 'RECENT',
    kJobs: 'JOBS',
    kCurrentStep: 'CURRENT STEP',
    kLastPass: 'LAST PASS',
    kStep: 'STEP',
    kSource: 'SOURCE',
    kName: 'NAME',
    kConclusion: 'CONCLUSION',
    kDuration: 'DURATION',
    kTime: 'TIME',
    kRelease: 'RELEASE',
    kStage: 'STAGE',
    kWindow: 'WINDOW',
    kUpdated: 'UPDATED',
    kItems: 'ITEMS',
    kPolicy: 'POLICY',
    kTtl: 'TTL',
    kLastSampled: 'LAST SAMPLED',
    kStale: 'STALE'
  }
} as const

export type MessageKey = keyof typeof MESSAGES.zh

export function t(key: MessageKey, locale: Locale): string {
  return MESSAGES[locale][key] ?? MESSAGES.zh[key]
}

export function fmt(
  key: MessageKey,
  locale: Locale,
  n: number | string | Record<string, number | string>
): string {
  if (typeof n === 'object') {
    return t(key, locale).replace(/\{(\w+)\}/g, (m, k) => (k in n ? String(n[k]) : m))
  }
  return t(key, locale).replace('{n}', String(n))
}

/** 空闲态明确状态行：时间与结论全部来自 ci.checkedAt 与最近一次真实运行，不画假步骤 */
export function pipelineIdleText(ci: CiSnapshot, clockMs: number, locale: Locale): string {
  const pass = lastPassRun(ci)
  const time = formatEventTime(ci.checkedAt, clockMs, locale)
  const name = pass?.name || ''
  const conclusion = ciStateText(pass ? pass.conclusion : ci.state, locale)
  return fmt('pipelineIdleLine', locale, { time, name, conclusion }).replace(/\s+/g, ' ').trim()
}

/** 阶段词 → 样式类 / 双语显示名 */
export function stageMeta(stage: string, locale: Locale): { cls: string; label: string } {
  if (stage === '开发中') return { cls: 'blue', label: t('stageDev', locale) }
  if (stage === '规划中') return { cls: 'green', label: t('stagePlan', locale) }
  if (stage === '暂停或延期') return { cls: 'rose', label: t('stagePause', locale) }
  if (stage === '内测 Beta') return { cls: 'amber', label: t('stageBeta', locale) }
  if (stage === '已发布') return { cls: 'muted', label: t('stageReleased', locale) }
  return { cls: 'muted', label: stage }
}
