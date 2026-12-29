/**
 * 官网公开侧「开发实时看板」契约与静态兜底快照。
 *
 * 字段严格遵循 T-DevProgressBoard 计划 §3.1 公开载荷白名单；
 * 首屏 SSR 使用 FALLBACK_SNAPSHOT（不含分支名、commit、内部任务号、百分比、ETA），
 * 客户端挂载后由 GET /api/v1/public/dev-board 覆盖。
 */

export type Locale = 'zh' | 'en'
export type CiState = 'success' | 'failure' | 'in_progress'
export type RunConclusion = 'success' | 'failure' | 'superseded' | 'in_progress'
export type StageWord = '规划中' | '开发中' | '内测 Beta' | '待发版' | '已发布' | '暂停或延期'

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
export type JobStepState = 'done' | 'in_progress' | 'waiting' | 'failure'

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

/** 依赖图节点白名单 id（与后端 lane/ci-graph-api 契约逐字一致） */
export type GraphNodeId =
  | 'build'
  | 'agenttest'
  | 'matrix-test'
  | 'matrix-verify'
  | 'matrix-marketplace'
  | 'verifyplugin'
  | 'gate'
  | 'publish'
  | 'registry'
export type GraphNodeKind = 'single' | 'matrix'
export type GraphNodeState = 'done' | 'failure' | 'in_progress' | 'waiting' | 'skipped'

/** 公开依赖图节点：逐字段白名单重建，绝不透传内部编号/分支/commit/命令/路径 */
export interface PublicGraphNode {
  id: GraphNodeId
  label: string
  kind: GraphNodeKind
  state: GraphNodeState
  durationSec: number
  count?: number
  jobs?: PublicCiJob[]
}

export interface PublicGraphEdge {
  from: GraphNodeId
  to: GraphNodeId
}

export interface CiGraph {
  nodes: PublicGraphNode[]
  edges: PublicGraphEdge[]
}

export interface CiSnapshot {
  state: CiState
  checkedAt: string
  recentRuns: CiRun[]
  liveRun: LiveRun | null
  graph?: CiGraph
}

/** 需求池聚合数字（仅纯计数，不暴露具体标题） */
export interface FbSummary {
  inProgress: number | null
  shipped30d: number | null
  releaseCount: number | null
}

/** T-AiLiveActivityBoard 公开契约：白名单工作区 + 固定中性枚举 + 纯数字 + ISO 时间，绝不含 detail */
export const AI_WORKSPACES = ['main-plugin', 'admin', 'docs', 'jvtools-home', 'openidea-port'] as const
export type AiWorkspace = (typeof AI_WORKSPACES)[number]
export const AI_STATES = ['running', 'idle', 'offline'] as const
export type AiState = (typeof AI_STATES)[number]
export const AI_ACTIVITIES = ['代码实施中', '调研中', '界面验收中', '文档整理中', '空闲', '暂未上报'] as const
export type AiActivityName = (typeof AI_ACTIVITIES)[number]

/** 角色分布计数（仅 coder/researcher/designer 三个白名单键，0..99 整数） */
export interface AiActivityRoles {
  coder?: number
  researcher?: number
  designer?: number
}

export interface PublicAiActivityItem {
  workspace: AiWorkspace
  state: AiState
  activity: AiActivityName
  updatedAt: string
  agentCount?: number
  roles?: AiActivityRoles
  /** 当前最早运行中子任务开始时间（ISO），用于算「已持续」 */
  startedAt?: string
  /** 最近至多 3 个活动时间点（ISO，升序），无任何活动文本 */
  recent?: string[]
  /** 脱敏后的任务一句话（≤40 字，无编号/分支/commit/路径/凭据） */
  task?: string
  /** 并行子任务脱敏短句（≤3 条，按活跃时间倒序；无并行时等价于 task） */
  tasks?: string[]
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
  aiActivity?: PublicAiActivityItem[]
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
      topic: '待发版修复批次（FR-0065 / BB-0010）',
      stage: '待发版',
      summary: '回滚 SQL 带引号主键匹配、MCP 省略可选参数调用失败已合入 master，CI 全绿',
      window: '待下一版发行',
      updatedAt: '2026-12-29T04:00:00Z'
    },
    {
      topic: '注入文件失效 PluginException 跟进（FR-0064）',
      stage: '待发版',
      summary: 'IJPL-266173 已 Fixed（PR #4769），待 JetBrains 公开 build 后复验',
      window: '待上游发版',
      updatedAt: '2026-12-29T04:00:00Z'
    },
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

const STAGES: readonly string[] = ['规划中', '开发中', '内测 Beta', '待发版', '已发布', '暂停或延期']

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
const CONCLUSIONS: readonly RunConclusion[] = ['success', 'failure', 'superseded', 'in_progress']
const JOB_STATES: readonly JobState[] = ['done', 'in_progress', 'waiting', 'failure']
const JOB_STEP_STATES: readonly JobStepState[] = ['done', 'in_progress', 'waiting', 'failure']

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

const GRAPH_NODE_IDS: readonly GraphNodeId[] = [
  'build',
  'matrix-test',
  'agenttest',
  'matrix-marketplace',
  'matrix-verify',
  'gate',
  'verifyplugin',
  'publish',
  'registry'
]
const GRAPH_KINDS: readonly GraphNodeKind[] = ['single', 'matrix']
const GRAPH_STATES: readonly GraphNodeState[] = ['done', 'failure', 'in_progress', 'waiting', 'skipped']

/** ci.graph 缺失或为空时返回 undefined，前端整块隐藏，不画空壳、不编造拓扑 */
function normalizeGraph(raw: unknown): CiGraph | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const o = raw as Record<string, unknown>
  const seen = new Set<GraphNodeId>()
  const nodes: PublicGraphNode[] = []
  for (const item of arr(o.nodes).slice(0, 24)) {
    const no = obj(item)
    const id = str(no.id)
    if (!GRAPH_NODE_IDS.includes(id as GraphNodeId) || seen.has(id as GraphNodeId)) continue
    const label = cleanText(str(no.label))
    if (!label) continue
    const kind = GRAPH_KINDS.includes(no.kind as GraphNodeKind) ? (no.kind as GraphNodeKind) : 'single'
    const state = GRAPH_STATES.includes(no.state as GraphNodeState) ? (no.state as GraphNodeState) : 'waiting'
    const jobs = normalizeJobs(no.jobs)
    const count = positiveInt(no.count)
    const node: PublicGraphNode = {
      id: id as GraphNodeId,
      label,
      kind,
      state,
      durationSec: num(no.durationSec)
    }
    if (count !== null) node.count = count
    else if (kind === 'matrix' && jobs?.length) node.count = jobs.length
    if (jobs) node.jobs = jobs
    seen.add(id as GraphNodeId)
    nodes.push(node)
  }
  if (!nodes.length) return undefined
  const edges: PublicGraphEdge[] = []
  const edgeKeys = new Set<string>()
  for (const item of arr(o.edges).slice(0, 48)) {
    const eo = obj(item)
    const from = str(eo.from)
    const to = str(eo.to)
    if (!seen.has(from as GraphNodeId) || !seen.has(to as GraphNodeId) || from === to) continue
    const key = `${from}->${to}`
    if (edgeKeys.has(key)) continue
    edgeKeys.add(key)
    edges.push({ from: from as GraphNodeId, to: to as GraphNodeId })
  }
  return { nodes, edges }
}

function normalizeCi(raw: unknown): CiSnapshot {
  const o = obj(raw)
  const graph = normalizeGraph(o.graph)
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
    liveRun: normalizeLiveRun(o.liveRun),
    ...(graph ? { graph } : {})
  }
}

/** 角色白名单键（与后端 AI_ROLE_KEYS 逐字对齐） */
const AI_ROLE_KEYS = ['coder', 'researcher', 'designer'] as const
const MAX_AI_ROLE_COUNT = 99
/** recent 最多 3 个活动时间点 */
const MAX_AI_RECENT_POINTS = 3

/** roles 逐字段白名单重建：只收 coder/researcher/designer 的 0..99 整数；任一键非法则整条字段丢弃 */
function normalizeAiRoles(raw: unknown): AiActivityRoles | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const src = raw as Record<string, unknown>
  const roles: AiActivityRoles = {}
  for (const key of Object.keys(src)) {
    if (!AI_ROLE_KEYS.includes(key as (typeof AI_ROLE_KEYS)[number])) return undefined
    const value = src[key]
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > MAX_AI_ROLE_COUNT) {
      return undefined
    }
    roles[key as (typeof AI_ROLE_KEYS)[number]] = value
  }
  return Object.keys(roles).length ? roles : undefined
}

/** 任务一句话公开长度上限 */
const AI_TASK_MAX_LEN = 40
/**
 * 任务一句话禁用词/泄漏面（与后端 FORBIDDEN_PUBLIC_TEXT 同口径，另加 URL 与路径）：
 * 需求/悬赏/平台编号、分支名、commit、路径、URL、邮箱、凭据、金额、内网 IP —— 命中即整字段丢弃。
 */
const AI_TASK_LEAK_RE = new RegExp(
  [
    'https?:\\/\\/\\S+',
    '[\\w.+-]+@[^\\s，。；、]+',
    'T-\\d|SEC-|FR-\\d|BB-\\d|IJPL-',
    'token|signature|private_key|secret|password|bearer|gh[pousr]_',
    '[A-Za-z]:\\\\|\\\\{2,}|\\/{2,}|(?:^|\\s)\\/[\\w.-]+\\/',
    '\\b[0-9a-f]{40}\\b',
    '(?:feature|fix|hotfix|bugfix|chore|refactor)\\/',
    '¥|\\d+(?:\\.\\d+)?\\s*元|收款|订单号',
    '\\b10\\.\\d+\\.\\d+\\.\\d+\\b|\\b192\\.168\\.\\d+\\.\\d+\\b|\\b127\\.0\\.0\\.1\\b'
  ].join('|'),
  'i'
)

/** task 白名单重建：折叠空白、去控制符，命中禁用词整字段丢弃，超长按字边界截到 40 字 */
function normalizeAiTask(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const clean = raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
  if (!clean || AI_TASK_LEAK_RE.test(clean)) return undefined
  if (clean.length <= AI_TASK_MAX_LEN) return clean
  const cut = clean.slice(0, AI_TASK_MAX_LEN - 1).trimEnd()
  return cut ? `${cut}…` : undefined
}

/** tasks 逐条走同一套脱敏白名单清洗：至多 3 条、去重；无有效值返回 undefined */
function normalizeAiTasks(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: string[] = []
  for (const entry of raw.slice(0, 3)) {
    const task = normalizeAiTask(entry)
    if (task && !out.includes(task)) out.push(task)
  }
  return out.length ? out : undefined
}

/** recent 逐条白名单重建：只收合法 ISO，升序、去重、至多 3 个；无有效值返回 undefined */
function normalizeAiRecent(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: string[] = []
  for (const entry of raw.slice(0, MAX_AI_RECENT_POINTS * 2)) {
    const iso = str(entry)
    if (!iso) continue
    const ts = Date.parse(iso)
    if (Number.isNaN(ts)) continue
    const normalized = new Date(ts).toISOString()
    if (!out.includes(normalized)) out.push(normalized)
  }
  if (!out.length) return undefined
  out.sort()
  return out.slice(-MAX_AI_RECENT_POINTS)
}

/** 逐字段白名单重建 aiActivity：只放行 5 个工作区代号、固定中性枚举、ISO 时间与纯数字，
 *  以及 roles/startedAt/recent 三个可选字段；忽略 detail 等任何额外字段 */
function normalizeAiActivity(raw: unknown): PublicAiActivityItem[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const seen = new Set<AiWorkspace>()
  const items: PublicAiActivityItem[] = []
  for (const entry of arr(raw).slice(0, AI_WORKSPACES.length * 2)) {
    const o = obj(entry)
    const workspace = str(o.workspace)
    if (!AI_WORKSPACES.includes(workspace as AiWorkspace) || seen.has(workspace as AiWorkspace)) continue
    const state = str(o.state)
    if (!AI_STATES.includes(state as AiState)) continue
    const activity = str(o.activity)
    if (!AI_ACTIVITIES.includes(activity as AiActivityName)) continue
    const ts = Date.parse(str(o.updatedAt))
    if (Number.isNaN(ts)) continue
    const item: PublicAiActivityItem = {
      workspace: workspace as AiWorkspace,
      state: state as AiState,
      activity: activity as AiActivityName,
      updatedAt: new Date(ts).toISOString()
    }
    const count = positiveInt(o.agentCount)
    if (count !== null) item.agentCount = count
    const roles = normalizeAiRoles(o.roles)
    if (roles) item.roles = roles
    const startedTs = Date.parse(str(o.startedAt))
    if (!Number.isNaN(startedTs)) item.startedAt = new Date(startedTs).toISOString()
    const recent = normalizeAiRecent(o.recent)
    if (recent) item.recent = recent
    const task = normalizeAiTask(o.task)
    if (task) item.task = task
    const tasks = normalizeAiTasks(o.tasks)
    if (tasks) item.tasks = tasks
    seen.add(workspace as AiWorkspace)
    items.push(item)
  }
  if (!items.length) return undefined
  items.sort((a, b) => AI_WORKSPACES.indexOf(a.workspace) - AI_WORKSPACES.indexOf(b.workspace))
  return items
}

export function normalizeDevBoard(raw: unknown): DevBoardPayload {
  const o = obj(raw)
  const ci = normalizeCi(o.ci)
  const aiActivity = normalizeAiActivity(o.aiActivity)
  return {
    generatedAt: str(o.generatedAt),
    stale: bool(o.stale),
    latestStable: normalizeReleaseCard(o.latestStable),
    latestBeta: normalizeReleaseCard(o.latestBeta),
    inDevelopment: normalizeDevelopment(o.inDevelopment),
    recentReleases: normalizeRecentReleases(o.recentReleases),
    ci,
    fbSummary: normalizeFbSummary(o.fbSummary),
    ...(aiActivity ? { aiActivity } : {})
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

/** 白名单代号 → 中性中文/英文别名（不含路径、任务号、分支等内部信息） */
export const AI_WORKSPACE_NAMES: Record<AiWorkspace, { zh: string; en: string }> = {
  'main-plugin': { zh: '主仓', en: 'Main Plugin' },
  admin: { zh: '管理台', en: 'Admin' },
  docs: { zh: '文档站', en: 'Docs' },
  'jvtools-home': { zh: '工具站', en: 'JVTools Home' },
  'openidea-port': { zh: 'OpenIdea 端口', en: 'OpenIdea Port' }
}

export const AI_ACTIVITY_NAMES: Record<AiActivityName, { zh: string; en: string }> = {
  代码实施中: { zh: '代码实施中', en: 'Implementing' },
  调研中: { zh: '调研中', en: 'Researching' },
  界面验收中: { zh: '界面验收中', en: 'UI Review' },
  文档整理中: { zh: '文档整理中', en: 'Docs Work' },
  空闲: { zh: '空闲', en: 'Idle' },
  暂未上报: { zh: '暂未上报', en: 'Not Reported' }
}

export const AI_STATE_NAMES: Record<AiState, { zh: string; en: string }> = {
  running: { zh: '运行中', en: 'Active' },
  idle: { zh: '空闲', en: 'Idle' },
  offline: { zh: '暂未上报', en: 'Not Reported' }
}

/** 角色键 → 中性双语短名（不含任务内容） */
export const AI_ROLE_NAMES: Record<(typeof AI_ROLE_KEYS)[number], { zh: string; en: string }> = {
  coder: { zh: '开发', en: 'Coder' },
  researcher: { zh: '调研', en: 'Researcher' },
  designer: { zh: '设计', en: 'Designer' }
}

/** 白名单代号 → 工作区全称（仅公开仓库名与中性别名，抽屉标题用） */
export const AI_WORKSPACE_FULL: Record<AiWorkspace, { zh: string; en: string }> = {
  'main-plugin': { zh: '主仓 · mybatis-plus-sql-visualizer', en: 'Main Plugin · mybatis-plus-sql-visualizer' },
  admin: { zh: '管理台 · Admin Console', en: 'Admin Console' },
  docs: { zh: '文档站 · Docs Site', en: 'Docs Site' },
  'jvtools-home': { zh: '工具站 · JVTools Home', en: 'JVTools Home' },
  'openidea-port': { zh: 'OpenIdea 端口', en: 'OpenIdea Port' }
}

/** 时长跨度：秒级 → 分钟 → 小时，保持短小可读 */
function aiSpanText(ms: number, locale: Locale): string {
  const sec = Math.max(0, Math.floor(ms / 1000))
  if (sec < 60) return locale === 'en' ? '<1m' : '不到 1 分钟'
  const min = Math.floor(sec / 60)
  if (min < 60) return locale === 'en' ? `${min}m` : `${min} 分钟`
  const hour = Math.floor(min / 60)
  const rest = min % 60
  if (locale === 'en') return rest ? `${hour}h ${rest}m` : `${hour}h`
  return rest ? `${hour} 小时 ${rest} 分` : `${hour} 小时`
}

/** 角色分布：`开发 1 · 调研 1` / `Coder 1 · Researcher 1`；无 roles 或全 0 返回空串 */
function aiRolesText(roles: AiActivityRoles | undefined, locale: Locale): string {
  if (!roles) return ''
  const parts: string[] = []
  for (const key of AI_ROLE_KEYS) {
    const count = roles[key]
    if (!count) continue
    parts.push(`${AI_ROLE_NAMES[key][locale]} ${count}`)
  }
  return parts.join(' · ')
}

/**
 * 持续/空闲时长：运行中用 startedAt（缺失时不猜，留空），idle 用 updatedAt 算空闲，
 * offline 固定「已离线」，不编造时间。
 */
function aiDurationText(item: PublicAiActivityItem, clockMs: number, locale: Locale): string {
  if (item.state === 'offline') return locale === 'en' ? 'Offline' : '已离线'
  if (item.state === 'running') {
    const started = Date.parse(item.startedAt || '')
    if (Number.isNaN(started) || clockMs < started) return ''
    const span = aiSpanText(clockMs - started, locale)
    return locale === 'en' ? `Running ${span}` : `已持续 ${span}`
  }
  const updated = Date.parse(item.updatedAt)
  if (Number.isNaN(updated) || clockMs < updated) return ''
  const span = aiSpanText(clockMs - updated, locale)
  return locale === 'en' ? `Idle ${span}` : `空闲 ${span}`
}

export interface AiActivityRow {
  item: PublicAiActivityItem
  workspace: string
  workspaceFull: string
  activity: string
  state: string
  count: string
  countRaw: string
  time: string
  /** 上次活动绝对时间（抽屉用） */
  updatedAtText: string
  /** 角色分布短句，无 roles 为空串 */
  rolesText: string
  /** 已持续 / 空闲 / 已离线 时长，无法计算时为空串 */
  durationText: string
  /** 当前最早运行中子任务开始时间（抽屉用），缺失为空串 */
  startedAtText: string
  /** 最近活动时间线（时间点，无任何文本） */
  recentTexts: string[]
  /** 「正在做：…」任务摘要（并行时取前两条，已脱敏），无 task 为空串 */
  taskLine: string
  /** 并行任务逐条脱敏短句（≤3 条，详情抽屉逐行展示） */
  tasks: string[]
  /** 并行项数短句，如「2 项并行」；无并行为空串 */
  parallelText: string
}

/** 仅由白名单枚举 + 纯数字 + 角色计数 + ISO 时间生成展示行；无数据或全 offline 返回空数组 */
export function buildAiActivityRows(
  items: PublicAiActivityItem[] | undefined,
  clockMs: number,
  locale: Locale
): AiActivityRow[] {
  if (!items?.length || items.every((item) => item.state === 'offline')) return []
  return items.map((item) => {
    const countRaw = item.agentCount === undefined ? '' : String(item.agentCount)
    const startedTs = Date.parse(item.startedAt || '')
    const tasks: string[] = []
    for (const raw of [...(Array.isArray(item.tasks) ? item.tasks : []), ...(item.task ? [item.task] : [])]) {
      const text = cleanText(raw)
      if (!text || tasks.includes(text)) continue
      tasks.push(text)
      if (tasks.length >= 3) break
    }
    return {
      item,
      workspace: AI_WORKSPACE_NAMES[item.workspace][locale],
      workspaceFull: AI_WORKSPACE_FULL[item.workspace][locale],
      activity: AI_ACTIVITY_NAMES[item.activity][locale],
      state: AI_STATE_NAMES[item.state][locale],
      count: countRaw
        ? locale === 'en'
          ? `${countRaw} ${item.agentCount === 1 ? 'task' : 'tasks'}`
          : `${countRaw} 个子任务`
        : '',
      countRaw,
      time: formatRelative(item.updatedAt, clockMs, locale) || t('empty', locale),
      updatedAtText: formatEventTime(item.updatedAt, clockMs, locale),
      rolesText: aiRolesText(item.roles, locale),
      durationText: aiDurationText(item, clockMs, locale),
      startedAtText: Number.isNaN(startedTs) ? '' : formatEventTime(item.startedAt as string, clockMs, locale),
      recentTexts: (item.recent || []).map((iso) => formatEventTime(iso, clockMs, locale)),
      taskLine: tasks.length ? `${t('aiTaskLabel', locale)}${tasks[0]}` : '',
      tasks,
      parallelText: item.agentCount && item.agentCount > 1 ? fmt('aiParallel', locale, item.agentCount) : ''
    }
  })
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

/** 节点右上短耗时：45s / 1m12s / 1h02m（不放中文长词，保证卡片内不折行） */
export function formatGraphDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0))
  if (!s) return ''
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  const r = s % 60
  if (m < 60) return r ? `${m}m${r}s` : `${m}m`
  const h = Math.floor(m / 60)
  return `${h}h${String(m % 60).padStart(2, '0')}m`
}

/** 依赖图节点状态 → 中英展示词（不透出内部枚举） */
export function graphStateText(state: GraphNodeState, locale: Locale): string {
  if (state === 'done') return t('jobDone', locale)
  if (state === 'failure') return t('failure', locale)
  if (state === 'in_progress') return t('stateRunning', locale)
  if (state === 'skipped') return t('graphSkipped', locale)
  return t('stepWaiting', locale)
}

/** SVG 卡片内标签按视觉宽度截断，避免长白名单标签撞到右上耗时 */
function fitGraphLabel(label: string, maxUnits = 10.5): string {
  let units = 0
  let out = ''
  for (const ch of label) {
    const w = ch.charCodeAt(0) >= 0x2e80 ? 1 : 0.55
    if (units + w > maxUnits) return `${out.trimEnd()}…`
    units += w
    out += ch
  }
  return out
}

export interface CiGraphNodeLayout {
  node: PublicGraphNode
  x: number
  y: number
  w: number
  h: number
  layer: number
  labelText: string
  tabLabel: string
  tabW: number
  durationText: string
  stateText: string
  totalCount: number
  doneCount: number
  summaryText: string
  expandText: string
}

export interface CiGraphEdgeLayout {
  from: GraphNodeId
  to: GraphNodeId
  x1: number
  y1: number
  x2: number
  y2: number
  d: string
}

export interface CiGraphModel {
  nodes: CiGraphNodeLayout[]
  edges: CiGraphEdgeLayout[]
  width: number
  height: number
  columns: number
}

const GRAPH_CARD_W = 208
const GRAPH_SINGLE_H = 52
const GRAPH_MATRIX_H = 84
const GRAPH_GAP_X = 64
const GRAPH_GAP_Y = 24
const GRAPH_PAD = 24

/**
 * 完全由 ci.graph.nodes / edges 推导的分层布局：
 * 拓扑最长路径定层，同层按契约顺序自上而下排列，连线为三次贝塞尔曲线；
 * 无硬编码拓扑、无写死状态、无编造依赖。
 */
export function buildCiGraphModel(graph: CiGraph, locale: Locale): CiGraphModel {
  const nodeById = new Map<GraphNodeId, PublicGraphNode>()
  for (const n of graph.nodes) nodeById.set(n.id, n)
  const orderOf = (id: GraphNodeId) => GRAPH_NODE_IDS.indexOf(id)
  const validEdges = graph.edges.filter((e) => nodeById.has(e.from) && nodeById.has(e.to) && e.from !== e.to)

  const indegree = new Map<GraphNodeId, number>()
  const outgoing = new Map<GraphNodeId, GraphNodeId[]>()
  const depth = new Map<GraphNodeId, number>()
  for (const n of graph.nodes) {
    indegree.set(n.id, 0)
    depth.set(n.id, 0)
    outgoing.set(n.id, [])
  }
  for (const e of validEdges) {
    indegree.set(e.to, (indegree.get(e.to) || 0) + 1)
    outgoing.get(e.from)!.push(e.to)
  }
  const queue = graph.nodes
    .filter((n) => indegree.get(n.id) === 0)
    .map((n) => n.id)
    .sort((a, b) => orderOf(a) - orderOf(b))
  const settled = new Set<GraphNodeId>()
  while (queue.length) {
    const id = queue.shift()!
    settled.add(id)
    const d = depth.get(id) || 0
    for (const next of outgoing.get(id) || []) {
      depth.set(next, Math.max(depth.get(next) || 0, d + 1))
      const left = (indegree.get(next) || 0) - 1
      indegree.set(next, left)
      if (left === 0) {
        queue.push(next)
        queue.sort((a, b) => orderOf(a) - orderOf(b))
      }
    }
  }
  // 循环依赖兜底：未入队的节点按契约顺序放到末层，不丢节点
  let fallbackDepth = Math.max(0, ...depth.values()) + 1
  for (const n of graph.nodes) {
    if (!settled.has(n.id)) depth.set(n.id, fallbackDepth++)
  }

  const layers = new Map<number, PublicGraphNode[]>()
  for (const n of graph.nodes) {
    const layer = depth.get(n.id) || 0
    if (!layers.has(layer)) layers.set(layer, [])
    layers.get(layer)!.push(n)
  }
  const sortedLayers = [...layers.keys()].sort((a, b) => a - b)
  for (const layer of sortedLayers) layers.get(layer)!.sort((a, b) => orderOf(a.id) - orderOf(b.id))
  const colHeights = sortedLayers.map((layer) =>
    layers.get(layer)!.reduce((sum, n) => sum + (n.kind === 'matrix' ? GRAPH_MATRIX_H : GRAPH_SINGLE_H), 0) +
    GRAPH_GAP_Y * Math.max(0, layers.get(layer)!.length - 1)
  )
  const maxColH = Math.max(0, ...colHeights)

  const nodes: CiGraphNodeLayout[] = []
  const layoutById = new Map<GraphNodeId, CiGraphNodeLayout>()
  sortedLayers.forEach((layer, colIdx) => {
    const list = layers.get(layer)!
    let y = GRAPH_PAD + (maxColH - colHeights[colIdx]) / 2
    const x = GRAPH_PAD + colIdx * (GRAPH_CARD_W + GRAPH_GAP_X)
    for (const n of list) {
      const h = n.kind === 'matrix' ? GRAPH_MATRIX_H : GRAPH_SINGLE_H
      const totalCount = n.count ?? n.jobs?.length ?? 0
      const doneCount = n.jobs ? n.jobs.filter((j) => j.state === 'done').length : 0
      const stateText = graphStateText(n.state, locale)
      const summaryText =
        n.kind === 'matrix'
          ? n.jobs?.length
            ? `${doneCount} ${locale === 'en' ? 'jobs completed' : '个作业已完成'}`
            : totalCount > 0
              ? `${totalCount} ${locale === 'en' ? 'jobs' : '个作业'}`
              : ''
          : ''
      const tabLabel = n.kind === 'matrix' ? fitGraphLabel(n.label, 14) : ''
      const tabW = Math.min(168, Math.max(58, Math.round([...tabLabel].reduce((s, c) => s + (c.charCodeAt(0) >= 0x2e80 ? 11 : 6.2), 16))))
      const layout: CiGraphNodeLayout = {
        node: n,
        x,
        y,
        w: GRAPH_CARD_W,
        h,
        layer,
        labelText: fitGraphLabel(n.label),
        tabLabel,
        tabW,
        durationText: formatGraphDuration(n.durationSec),
        stateText,
        totalCount,
        doneCount,
        summaryText,
        expandText: fmt('graphShowJobs', locale, totalCount)
      }
      nodes.push(layout)
      layoutById.set(n.id, layout)
      y += h + GRAPH_GAP_Y
    }
  })

  const edges: CiGraphEdgeLayout[] = validEdges.map((e) => {
    const a = layoutById.get(e.from)!
    const b = layoutById.get(e.to)!
    const x1 = a.x + a.w
    const y1 = a.y + a.h / 2
    const x2 = b.x
    const y2 = b.y + b.h / 2
    const bend = Math.max(36, Math.abs(x2 - x1) * 0.52)
    return {
      from: e.from,
      to: e.to,
      x1,
      y1,
      x2,
      y2,
      d: `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`
    }
  })

  return {
    nodes,
    edges,
    width: GRAPH_PAD * 2 + sortedLayers.length * GRAPH_CARD_W + Math.max(0, sortedLayers.length - 1) * GRAPH_GAP_X,
    height: GRAPH_PAD * 2 + maxColH + 14,
    columns: sortedLayers.length
  }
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
    buildTitle: '构建与检查',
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
    stagePendingRelease: '待发版',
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
    graphTitle: '构建依赖图',
    graphTrigger: '触发',
    graphSampled: '采样',
    graphTotalDuration: '总耗时',
    graphJobsCount: '{n} 个作业',
    graphShowJobs: '展开全部 {n} 个作业',
    graphSkipped: '已跳过',
    graphScrollHint: '横向滚动查看完整依赖图',
    graphFit: '适应',
    graphZoomIn: '放大依赖图',
    graphZoomOut: '缩小依赖图',
    graphZoomReset: '适应视图',
    graphBackToGraph: '← 返回依赖图',
    graphBackToJobs: '← 返回作业列表',
    graphAllJobsTitle: '全部作业',
    graphCompletedCount: '{d}/{t} 个作业已完成',
    graphFilterAll: '全部',
    graphFilterDone: '成功',
    graphFilterFailure: '失败',
    graphFilterSkipped: '跳过',
    graphNoMatchingJobs: '没有符合筛选条件的作业',
    graphStepStart: '作业开始',
    graphStepDuration: '作业耗时',
    graphStepInfo: '状态 {state} · {start} {time} · {dur} {duration}',
    graphNodeKind: '节点类型',
    graphNodeKindSingle: '单作业',
    graphNodeKindMatrix: '矩阵作业',
    graphNodeJobs: '作业数量',
    graphNodeDeps: '依赖数',
    graphNoJobs: '该节点暂无作业明细',
    graphSource: 'GitHub Actions workflow（白名单摘要）',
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
    kStale: 'STALE',
    aiTitle: 'AI 正在做什么',
    aiMeta: '白名单工作区 · 中性状态',
    aiDrawerTag: 'AI ACTIVITY',
    aiDrawerSource: '白名单工作区中性状态摘要',
    aiDrawerPolicy:
      '仅显示白名单工作区的中性活动状态与脱敏后的一句话任务摘要，任务原文不对外公开；采集自本机 Alma，30 分钟无活动转离线',
    aiTimelineCap: '最近活动时间线',
    aiTaskLabel: '正在做：',
    aiParallel: '{n} 项并行',
    aiParallelTask: '并行任务 {n}',
    kWorkspace: 'WORKSPACE',
    kActivity: 'ACTIVITY',
    kSubtasks: 'SUBTASKS',
    kRoles: 'ROLES',
    kStarted: 'STARTED',
    kLastActivity: 'LAST ACTIVITY',
    kDataUpdated: 'DATA UPDATED',
    kTask: 'TASK'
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
    buildTitle: 'Build & Checks',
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
    stagePendingRelease: 'Pending release',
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
    graphTitle: 'Workflow Graph',
    graphTrigger: 'Trigger',
    graphSampled: 'Sampled',
    graphTotalDuration: 'Total duration',
    graphJobsCount: '{n} jobs',
    graphShowJobs: 'Show all {n} jobs',
    graphSkipped: 'Skipped',
    graphScrollHint: 'Scroll horizontally to view the full graph',
    graphFit: 'Fit',
    graphZoomIn: 'Zoom in',
    graphZoomOut: 'Zoom out',
    graphZoomReset: 'Fit view',
    graphBackToGraph: '← Back to graph',
    graphBackToJobs: '← Back to jobs',
    graphAllJobsTitle: 'All jobs',
    graphCompletedCount: '{d}/{t} jobs completed',
    graphFilterAll: 'All',
    graphFilterDone: 'Success',
    graphFilterFailure: 'Failed',
    graphFilterSkipped: 'Skipped',
    graphNoMatchingJobs: 'No jobs match this filter',
    graphStepStart: 'Job started',
    graphStepDuration: 'Job duration',
    graphStepInfo: '{state} · {start} {time} · {dur} {duration}',
    graphNodeKind: 'Node type',
    graphNodeKindSingle: 'Single job',
    graphNodeKindMatrix: 'Matrix jobs',
    graphNodeJobs: 'Jobs',
    graphNodeDeps: 'Dependencies',
    graphNoJobs: 'No job details for this node',
    graphSource: 'GitHub Actions workflow (whitelisted summary)',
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
    kStale: 'STALE',
    aiTitle: 'What AI is doing',
    aiMeta: 'Whitelisted workspaces · neutral status',
    aiDrawerTag: 'AI ACTIVITY',
    aiDrawerSource: 'Neutral status summary from whitelisted workspaces',
    aiDrawerPolicy:
      'Only neutral activity status and a sanitized one-line task summary of whitelisted workspaces are shown; raw task content is not public. Collected from the local Alma instance; goes offline after 30 minutes without activity.',
    aiTimelineCap: 'Recent activity timeline',
    aiTaskLabel: 'Now: ',
    aiParallel: '{n} in parallel',
    aiParallelTask: 'Parallel task {n}',
    kWorkspace: 'WORKSPACE',
    kActivity: 'ACTIVITY',
    kSubtasks: 'SUBTASKS',
    kRoles: 'ROLES',
    kStarted: 'STARTED',
    kLastActivity: 'LAST ACTIVITY',
    kDataUpdated: 'DATA UPDATED',
    kTask: 'TASK'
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
  if (stage === '待发版') return { cls: 'violet', label: t('stagePendingRelease', locale) }
  if (stage === '已发布') return { cls: 'muted', label: t('stageReleased', locale) }
  return { cls: 'muted', label: stage }
}
