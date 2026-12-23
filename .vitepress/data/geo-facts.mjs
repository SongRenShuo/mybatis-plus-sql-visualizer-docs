// GEO 元信息带单一数据源：页面路由 → [{ id, text }]
// 共享常量集中在顶部，避免版本/能力数字散落在 24 个 md 中；每个断言均可在对应页正文找到依据。

const IDE = 'IntelliJ IDEA 2024.3+'
const FREE = '免费开源 · 无遥测'
const DIALECTS = '15 种方言'
const MCP = '11 个只读 MCP 工具'
const MARKETPLACE = 'Marketplace ID 33633'
const DIALECTS_PAGINATION = '15 种方言分页'
const TRIGGER = 'gutter 图标 / Alt+Shift+Q'
const NO_DB = '不启动项目 / 不连数据库'

const IDE_EN = 'IntelliJ IDEA 2024.3+'
const FREE_EN = 'Free & open source · no telemetry'
const DIALECTS_EN = '15 SQL dialects'
const MCP_EN = '11 read-only MCP tools'
const MARKETPLACE_EN = 'Marketplace ID 33633'
const DIALECTS_PAGINATION_EN = '15-dialect pagination'
const TRIGGER_EN = 'Gutter icon / Alt+Shift+Q'
const NO_DB_EN = 'No app launch or database connection'

const shared = (id, zh, en) => ({ id, zh, en })
const SHARED = {
  ide: shared('fact-ide', IDE, IDE_EN),
  free: shared('fact-pricing', FREE, FREE_EN),
  dialects: shared('fact-dialects', DIALECTS, DIALECTS_EN),
  mcp: shared('fact-mcp', MCP, MCP_EN),
  marketplace: shared('fact-marketplace', MARKETPLACE, MARKETPLACE_EN),
  dialectsPagination: shared('fact-dialects', DIALECTS_PAGINATION, DIALECTS_PAGINATION_EN),
  trigger: shared('fact-trigger', TRIGGER, TRIGGER_EN),
  noDb: shared('fact-no-db', NO_DB, NO_DB_EN)
}

const fact = (id, zh, en) => ({ id, zh, en })
const zh = (entries) => entries.map(({ id, zh: text }) => ({ id, text }))
const en = (entries) => entries.map(({ id, en: text }) => ({ id, text }))

// 12 组核心指南/功能 × 中英 = 24 页；试点 4 页文案与锚点 id 保持不变
const GROUPS = [
  {
    route: '/guide/getting-started',
    entries: [
      SHARED.marketplace,
      fact('fact-onboard', '3 分钟上手', 'Get up and running in 3 minutes'),
      SHARED.trigger,
      fact('fact-install', 'Marketplace 搜 MyBatis SQL Visualizer', 'Search MyBatis SQL Visualizer in Marketplace')
    ]
  },
  {
    route: '/guide/compatibility',
    entries: [
      SHARED.ide,
      fact('fact-editions', 'Community / Ultimate / Android Studio 均支持', 'Community, Ultimate & Android Studio supported'),
      fact('fact-jbr', 'IDE 自带 JBR，无需额外 JDK', 'Bundled JBR — no extra JDK'),
      fact('fact-no-dep', '项目侧零依赖，纯本地静态分析', 'Zero project dependencies, local static analysis'),
      fact('fact-ultimate', 'Ultimate 专属：Ctrl+Enter 直接执行 SQL', 'Ultimate only: Ctrl+Enter executes SQL')
    ]
  },
  {
    route: '/guide/configuration',
    entries: [
      SHARED.mcp,
      fact('fact-settings', 'Settings > Tools > SQL Visualizer', 'Settings > Tools > SQL Visualizer'),
      fact('fact-restart', '改完即生效，无需重启 IDE', 'Applies immediately, no IDE restart'),
      fact('fact-project', '项目级 10 项覆盖', '10 project-level overrides')
    ]
  },
  {
    route: '/guide/faq',
    entries: [SHARED.ide, SHARED.free, SHARED.dialects, SHARED.mcp, SHARED.marketplace]
  },
  {
    route: '/guide/view-final-sql',
    entries: [
      SHARED.noDb,
      fact('fact-scenarios', '按 5 种场景给出做法', '5 scenarios with matching approaches'),
      fact('fact-no-p6spy', '无需 p6spy，不改数据源配置', 'No p6spy, no datasource changes'),
      fact('fact-static', '静态解析调用链，无需启动应用', 'Static chain parsing — no app launch')
    ]
  },
  {
    route: '/guide/offline',
    entries: [
      SHARED.free,
      fact('fact-offline', '核心功能全部离线可用', 'Core features work fully offline'),
      fact('fact-network', '仅 2 处可选网络出口', 'Only 2 optional network endpoints'),
      fact('fact-no-upload', '不上传代码或 SQL · 无埋点', 'No code or SQL upload · no analytics')
    ]
  },
  {
    route: '/features/wrapper-preview',
    entries: [
      fact('fact-static', '静态解析 Wrapper 链，无需启动项目/连库', 'Static Wrapper parsing — no app or database needed'),
      fact('fact-trigger', 'gutter 图标 / Convert to SQL / Alt+Shift+Q', 'Gutter icon / Convert to SQL / Alt+Shift+Q'),
      fact('fact-scope', 'Lambda 与字符串版 Wrapper', 'Lambda & string-based Wrappers'),
      SHARED.dialectsPagination
    ]
  },
  {
    route: '/features/sql-log',
    entries: [
      SHARED.dialects,
      fact('fact-capture', '增强捕获（默认） / 控制台捕获（回落）', 'Enhanced capture (default) / console capture (fallback)'),
      fact('fact-params', '? 自动填实参 · 耗时 · 影响行数', 'Auto-filled ? params · duration · affected rows'),
      fact('fact-source', '真实调用栈直达源码位置', 'Real call stack jumps to source')
    ]
  },
  {
    route: '/features/mcp',
    entries: [
      SHARED.mcp,
      fact('fact-ide-mcp', 'IDEA 2025.2+ 内置 MCP Server', 'IDEA 2025.2+ built-in MCP Server'),
      fact('fact-groups', '拿 SQL 5 / 看库 2 / 执行前把关 4', 'Get SQL 5 / inspect DB 2 / pre-exec checks 4'),
      fact('fact-no-code', '不改项目代码，零额外配置', 'No project code or extra config')
    ]
  },
  {
    route: '/features/xml-preview',
    entries: [
      SHARED.trigger,
      fact('fact-dynamic', 'foreach / if / choose 按 MyBatis 语义渲染', 'foreach / if / choose rendered per MyBatis semantics'),
      fact('fact-ognl', 'OGNL 表达式可在面板勾选', 'OGNL expressions toggleable in the panel'),
      fact('fact-hql', 'Hibernate HQL / JPA JPQL 同样可预览', 'Hibernate HQL & JPA JPQL also supported')
    ]
  },
  {
    route: '/features/sql-preview-workbench',
    entries: [
      SHARED.free,
      fact('fact-shortcut', 'Alt+Shift+P（macOS Cmd+Shift+P）', 'Alt+Shift+P (macOS Cmd+Shift+P)'),
      fact('fact-forms', '纯 SQL / mapper XML / iBatis 2', 'Plain SQL / mapper XML / iBatis 2'),
      fact('fact-limit', '输入上限 10 万字符', '100,000-character input cap')
    ]
  },
  {
    route: '/features/dialect-support',
    entries: [
      SHARED.dialects,
      fact('fact-ga', '自 v2026.10.31 起转正发行', 'Graduated from beta in v2026.10.31'),
      fact('fact-scope', '分页 / 标识符引用 / UPSERT / 批量插入', 'Pagination / identifier quoting / UPSERT / batch inserts'),
      fact('fact-explain', 'EXPLAIN 执行计划按方言输出', 'EXPLAIN plans dispatched by dialect')
    ]
  }
]

export const GEO_FACTS = Object.fromEntries(
  GROUPS.flatMap(({ route, entries }) => [
    [route, zh(entries)],
    [`/en${route}`, en(entries)]
  ])
)
