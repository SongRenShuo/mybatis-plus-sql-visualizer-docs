import { defineConfig, type HeadConfig } from 'vitepress'
import llmstxt from 'vitepress-plugin-llms'
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, extname, resolve, sep } from 'node:path'
import { imageSize } from 'image-size'

// dev server 只服务源码目录，构建产物里的 pagefind 索引（npm run build 生成）不在其列，
// 站内搜索弹窗会落到「加载失败」。这里把 .vitepress/dist/pagefind 只读挂到 /pagefind；
// 索引还没构建时放行，由前端提示先跑一次 build。仅作用于 dev（apply: 'serve'）。
function pagefindDevAssets() {
  const dir = resolve(dirname(fileURLToPath(import.meta.url)), 'dist/pagefind')
  const prefix = dir + sep
  const types: Record<string, string> = {
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.wasm': 'application/wasm',
    '.pagefind': 'application/wasm',
    '.pf_meta': 'application/octet-stream'
  }
  return {
    name: 'pagefind-dev-assets',
    apply: 'serve' as const,
    configureServer(server: any) {
      server.middlewares.use('/pagefind', (req: any, res: any, next: any) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next()
        const rel = decodeURIComponent((req.url || '/').split('?')[0])
        const file = resolve(dir, '.' + rel)
        if (file !== dir && !file.startsWith(prefix)) return next()
        if (!existsSync(file) || !statSync(file).isFile()) return next()
        res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream')
        if (req.method === 'HEAD') return res.end()
        createReadStream(file).pipe(res)
      })
    }
  }
}

// 插件版本单一来源：构建前由 scripts/sync-plugin-version.mjs 写入
// （同级插件仓 gradle.properties → Marketplace API → 保留现值），
// 这里读它注入 JSON-LD softwareVersion；前端兜底见 theme/composables/usePluginVersion.js。
const pluginVersion: string = (() => {
  try {
    const p = resolve(dirname(fileURLToPath(import.meta.url)), 'data/plugin-version.json')
    return JSON.parse(readFileSync(p, 'utf8')).version
  } catch {
    return 'unknown'
  }
})()

// 站点主描述（og:description 与站点 description 同文，避免两处手写漂移）
// 2026-11-23 实体强化：开头用全名（llms.txt 的 > 摘要行直接取这条），并单列 MCP 能力一句，
// 让「MyBatis SQL Visualizer」与「12 个 MCP 工具」在 llms.txt 开头即可检索到。
// 2026-11-23 二轮（CSDN SEO 扩展诊断）：原 252 字符，og:description 过长且首页 meta description 165 超 150-160 区间；
// 压到 159 字符，兼顾 og:description 与 llms.txt 摘要行（目录条目仍带各页 description，信息不丢）。
const siteDescription =
  'MyBatis SQL Visualizer 是 IntelliJ IDEA 的 SQL 调试插件：不启动项目即可预览 MyBatis-Plus Wrapper、mapper XML、注解与 HQL 的 SQL；运行期捕获真实参数与耗时，慢查询标红并跳回源码；另提供 12 个 MCP 工具供 AI 编码助手调用。'

// ---------- sitemap 构建期语义与图片内容补充（T-SitemapOptimization 路线 A） ----------
// VitePress 1.6.4 的 sitemap.transformItems 是生成 sitemap.xml 前的唯一扩展点：
// 补齐与 transformHead 同源的 x-default、把 lastmod 归一为 W3C 日期、补充站内图片，
// 并按「中文全站 → 英文全站，栏目 → 路径」稳定排序。URL 集合完全沿用 VitePress 的页面集合。
type SitemapItemLike = {
  url: string
  lastmod?: string | number | Date
  links?: { lang: string; url: string }[]
  img?: { url: string; title?: string; caption?: string }[]
}

const SITEMAP_BASE = 'https://sql-visualizer.jvtools.cn'
const SITE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC_DIR = resolve(SITE_ROOT, 'public')

// 站点实体与外部身份（JSON-LD WebSite / SoftwareApplication / BreadcrumbList / TechArticle 共用）
const ORG_NAME = 'SQL Visualizer'
const AUTHOR_NAME = 'SongRenShuo'
const MARKETPLACE_URL = 'https://plugins.jetbrains.com/plugin/33633-mybatis-sql-visualizer'
const GITHUB_URL = 'https://github.com/SongRenShuo/mybatis-plus-sql-visualizer'
const GITEE_URL = 'https://gitee.com/SongRenShuo/mybatis-plus-sql-visualizer'

// JSON-LD 内联进 <script> 时把 < / > 转成 Unicode 转义，防止标题或描述里的 </script> 提前闭合标签；
// JSON.parse 会还原成原字符，校验与搜索引擎解析都不受影响。
function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e')
}

// 栏目名中英对应（与导航 / 侧栏一致），用于 BreadcrumbList 的中间层级
const SECTION_LABELS = {
  zh: { features: '功能详解', guide: '使用指南', about: '关于', links: '账号矩阵' },
  en: { features: 'Features', guide: 'Guides', about: 'About', links: 'Social links' }
} as const

// 页面修改日期：优先取 VitePress 由 git log 填充的 pageData.lastUpdated，
// 与 sitemap 的 <lastmod> 同源；缺失时回退到该页 git 提交日期或文件 mtime。
function pageDateModified(relativePath?: string, lastUpdated?: number): string | undefined {
  const fromLastUpdated = normalizeSitemapDate(lastUpdated)
  if (fromLastUpdated) return fromLastUpdated
  if (!relativePath) return undefined
  const file = resolve(SITE_ROOT, relativePath)
  if (!existsSync(file)) return undefined
  try {
    const out = execFileSync('git', ['log', '-1', '--pretty=%ai', relativePath], {
      cwd: SITE_ROOT,
      encoding: 'utf8'
    })
    return normalizeSitemapDate(out.trim())
  } catch {
    return normalizeSitemapDate(statSync(file).mtime)
  }
}

const HTML_ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0'
}

function decodeHtmlEntities(input: string): string {
  return input.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (full, name: string) => {
    if (name[0] === '#') {
      const code = name[1] === 'x' || name[1] === 'X'
        ? parseInt(name.slice(2), 16)
        : parseInt(name.slice(1), 10)
      if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return full
      try { return String.fromCodePoint(code) } catch { return full }
    }
    return HTML_ENTITIES[name.toLowerCase()] ?? full
  })
}

function normalizeSitemapDate(value?: string | number | Date): string | undefined {
  if (value === undefined || value === null || value === '') return undefined
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  return date.toISOString().slice(0, 10)
}

// 动态页 /about/changelog 与 /en/about/changelog 的内容来自 /api/changelog 的 Marketplace
// 数据，md 文件长期不动，不能拿 git 提交时间当 lastmod。依据：scripts/generate-changelog.mjs
// 每次成功拉取都会同步重写 .vitepress/data/changelog.json、latest-updates.json 与 facts.json；
// facts.json 的 syncedAt 由 changelog-core.mjs 的 factsFromEntries 以当天 UTC 日期写入，
// 且 writeIfChanged 在内容无变化时不重写文件（保持 mtime 稳定）。因此 syncedAt 既是数据
// 快照日期、又不会晚于构建日、且随数据更新而前移；降级时保留既有快照，仍反映磁盘真实版本。
// changelog.json 的 mtime 仅作 facts.json 缺失/损坏时的兜底。
function changelogSnapshotDate(): string | undefined {
  try {
    const facts = JSON.parse(readFileSync(resolve(SITE_ROOT, '.vitepress/data/facts.json'), 'utf8'))
    const fromFacts = normalizeSitemapDate(facts?.syncedAt)
    if (fromFacts) return fromFacts
  } catch { /* 落到 mtime 兜底 */ }
  try {
    return normalizeSitemapDate(statSync(resolve(SITE_ROOT, '.vitepress/data/changelog.json')).mtime)
  } catch {
    return undefined
  }
}

const ATTR_RE = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g

function readAttrs(attrText: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  for (const m of attrText.matchAll(ATTR_RE)) {
    attrs[m[1].toLowerCase()] = decodeHtmlEntities(m[2] ?? m[3] ?? m[4] ?? '')
  }
  return attrs
}

function urlToMdPath(url: string): string {
  let pathname: string
  try {
    pathname = new URL(url, SITEMAP_BASE).pathname
  } catch {
    return ''
  }
  pathname = pathname.replace(/^\/+/, '')
  if (!pathname || pathname.endsWith('/')) pathname += 'index'
  return pathname + '.md'
}

// 按页面源码抽取 <GifPlayer src alt>、<img src alt>、![alt](src) 的站内主演示 GIF；
// 仅收 / 开头、.gif 且去 query/hash 后 public/ 实际存在的资源，按 URL 去重、每页上限 8 条。
// 每个图片只写一个 ≤60 字的 <image:title>（取 alt 第一分句），避免 caption/title 重复把
// sitemap 撑成文本墙；alt 先解 HTML 实体，再交给 SitemapStream 统一转义。
const SITEMAP_MAX_IMAGES_PER_PAGE = 8
const SITEMAP_MAX_IMAGE_TITLE = 60

function extractPageImages(url: string): { url: string; title?: string }[] {
  const mdPath = urlToMdPath(url)
  const fullPath = resolve(SITE_ROOT, mdPath)
  if (!mdPath || !fullPath.startsWith(SITE_ROOT + sep) || !existsSync(fullPath)) return []
  const source = readFileSync(fullPath, 'utf8')
  const seen = new Set<string>()
  const images: { url: string; title?: string }[] = []

  const add = (rawSrc: string, rawAlt: string) => {
    if (images.length >= SITEMAP_MAX_IMAGES_PER_PAGE) return
    let path = decodeHtmlEntities(rawSrc.trim()).split(/[?#]/)[0]
    if (!path.startsWith('/') || path.startsWith('//') || !path.toLowerCase().endsWith('.gif')) return
    try { path = decodeURIComponent(path) } catch { /* 保留原样 */ }
    const abs = resolve(PUBLIC_DIR, '.' + path)
    if (!abs.startsWith(PUBLIC_DIR + sep) || !existsSync(abs) || !statSync(abs).isFile()) return
    const absoluteUrl = SITEMAP_BASE + path.split('/').map(encodeURIComponent).join('/')
    if (seen.has(absoluteUrl)) return
    seen.add(absoluteUrl)
    const firstClause = decodeHtmlEntities(rawAlt).replace(/\s+/g, ' ').trim().split(/[；;。\n]/)[0]
    const title = firstClause.slice(0, SITEMAP_MAX_IMAGE_TITLE).trim()
    const image: { url: string; title?: string } = { url: absoluteUrl }
    if (title) image.title = title
    images.push(image)
  }

  for (const m of source.matchAll(/<(GifPlayer|img)\b([^>]*)>/gi)) {
    const attrs = readAttrs(m[2])
    if (attrs.src) add(attrs.src, attrs.alt || '')
  }
  for (const m of source.matchAll(/!\[([^\]]*)\]\(\s*([^\s)]+)(?:\s+"[^"]*")?\s*\)/g)) {
    add(m[2], m[1])
  }
  return images
}

const SITEMAP_SECTIONS = ['/', '/about/', '/features/', '/guide/', '/links/']

// VitePress 传入的 item.url / links[].url 是相对路径且可能不带前导 /（如 `en/about/`），
// 统一补 / 后再与 hostname 拼接，避免拼出 `...cnen/about/`。
function toSitemapAbsUrl(raw: string): string {
  if (/^https?:\/\//i.test(raw)) return raw
  return SITEMAP_BASE + (raw.startsWith('/') ? raw : '/' + raw)
}

function sitemapSortKey(url: string): [number, number, string] {
  const isEn = url.startsWith('/en/') || url === '/en'
  const path = isEn ? url.slice('/en'.length) || '/' : url
  const section = path === '/' ? '/' : '/' + path.split('/')[1] + '/'
  const secIdx = SITEMAP_SECTIONS.indexOf(section)
  return [isEn ? 1 : 0, secIdx < 0 ? 99 : secIdx, path]
}

function optimizeSitemapItems(items: SitemapItemLike[]): SitemapItemLike[] {
  const changelogLastmod = changelogSnapshotDate()
  return items.map((item) => {
    const url = '/' + item.url.replace(/^\/+/, '')
    const isEn = url.startsWith('/en/') || url === '/en'
    const zhPath = isEn ? url.replace(/^\/en/, '') || '/' : url
    const enPath = isEn ? url : url === '/' ? '/en/' : `/en${url}`
    const linkMap = new Map<string, string>()
    for (const link of item.links ?? []) {
      linkMap.set(link.lang, toSitemapAbsUrl(link.url))
    }
    linkMap.set('zh-CN', SITEMAP_BASE + zhPath)
    linkMap.set('en-US', SITEMAP_BASE + enPath)
    linkMap.set('x-default', SITEMAP_BASE + zhPath)
    const links = ['zh-CN', 'en-US', 'x-default'].map((lang) => ({ lang, url: linkMap.get(lang)! }))

    let lastmod = normalizeSitemapDate(item.lastmod)
    if (changelogLastmod && (url === '/about/changelog' || url === '/en/about/changelog')) {
      lastmod = changelogLastmod
    }

    const img = extractPageImages(url)
    return { url, lastmod, links, ...(img.length ? { img } : {}) }
  }).sort((a, b) => {
    const ka = sitemapSortKey(a.url)
    const kb = sitemapSortKey(b.url)
    return ka[0] - kb[0] || ka[1] - kb[1] || (ka[2] < kb[2] ? -1 : ka[2] > kb[2] ? 1 : 0)
  })
}

// https://vitepress.dev/reference/site-config
export default defineConfig({
  // 死链门禁：只放行开发计划中确实无法解析的 localhost 示例，其余站内 / 外链死链一律构建期报错。
  // 严格模式（ignoreDeadLinks: false）全量构建探测过，当前公开页无死链。
  ignoreDeadLinks: [/^https?:\/\/localhost(:\d+)?(\/|$)/i],
  // 无后缀（clean）URL：VitePress 生成的站内链接（导航 / 侧栏 / 正文 / sitemap）一律不带 .html，
  // 与生产环境一致——CF Pages 默认把 `x.html` 308 跳到无后缀，站点若发 .html 链接等于每次多一跳
  //（实测 `/features/wrapper-preview.html` → 308 → 无后缀 200）。产物仍是 .html 文件，只是链接不带后缀。
  cleanUrls: true,

  // 2026-11-23：两处构建期修正。
  // ① 给导航 logo 补 alt。背景：VitePress 1.6.4 的 themeConfig.logo 对象形式（light/dark/alt）
  //    实测不渲染 alt，即使 light+dark 都给全，产物仍是 alt=""（配置被静默忽略，构建照常成功）；
  //    而 CSDN SEO 扩展按字面判定「图片缺少 ALT」。这里在构建期直接替换 HTML。
  //    注：装饰性 logo 写 alt=""+aria-hidden 本符合 a11y 规范，此改动只为过 SEO 工具检查。
  // ② 修 vitepress-plugin-llms 的路径分隔符。它在 Windows 下用路径拼接生成页面顶部
  //    「Are you an LLM? … at /guide\faq.md」提示，反斜杠进了 URL（线上实测所有内页都中招），
  //    AI 抓取时按此路径请求会 404，与 llms.txt 的对齐也断掉。统一换成正斜杠。
  transformHtml(code) {
    return code
      .replace(/(<img src="\/logo\.svg" )alt=""/g, '$1alt="SQL Visualizer"')
      .replace(/(read better optimized documentation at\s+)([^<\s"]+)/g,
        (_m, prefix, path) => prefix + path.replace(/\\/g, '/'))
  },

  // 文档页显示「最后更新于」（构建期按文件跑 git log 取最后一次提交时间），
  // 同时让 sitemap 自动带上 <lastmod>；单页可用 frontmatter `lastUpdated: false` 关闭。
  lastUpdated: true,

  // docs/ 为内部文档（开发计划、开发笔记、发行说明、验收文档、SQL 文件、memory-archive），
  // 不面向访客：直接从构建源排除，既不出页面，也不进 sitemap 与搜索索引。
  // tmp/ 是临时工作目录（探针脚本、构建日志、验收截图），同样不能出页面——
  // 2026-11-05 发现它此前没被排除，临时写进 tmp/ 的 markdown 会直接发布成公开页。
  srcExclude: ['docs/**', 'tmp/**', 'README.md'],

  // markdown 渲染层给所有表格包一层横向滚动容器（.mp-table-scroll，样式在
  // theme/style.css 表格段）：窄视口（769–1023 档正文列仅 550~694px）放不下
  // 的宽表在列内滚动，而不是把整页撑出横向滚动条；列宽足够时表格保持
  // display:table 全宽语义，桌面视觉零变化。
  markdown: {
    config(md) {
      const renderToken = (tokens: any, idx: number, options: any, env: any, self: any) =>
        self.renderToken(tokens, idx, options)
      const tableOpen = md.renderer.rules.table_open ?? renderToken
      const tableClose = md.renderer.rules.table_close ?? renderToken
      md.renderer.rules.table_open = (tokens, idx, options, env, self) =>
        '<div class="mp-table-scroll">' + tableOpen(tokens, idx, options, env, self)
      md.renderer.rules.table_close = (tokens, idx, options, env, self) =>
        tableClose(tokens, idx, options, env, self) + '</div>'
      // 静态 /demo/ 图弱网占位（计划 20261114-0027 五轮）：功能详解页的演示视频有
      // poster+宽高比占位，而 md 里直接写的静态演示图（安装流程截图、设置页截图、
      // 示意 SVG）什么都没有——弱网加载期间版面塌陷跳动。这里构建期实测尺寸注入
      // width/height（浏览器据此保留空间），并加 loading=lazy（不与首屏抢带宽）
      // 与 decoding=async。GifPlayer 组件位不经此路径（它是组件标签不是 md 图片）。
      const imageOpen = md.renderer.rules.image ?? renderToken
      md.renderer.rules.image = (tokens, idx, options, env, self) => {
        const token = tokens[idx]
        const src = (token.attrGet('src') || '').split('?')[0]
        if (src.startsWith('/demo/')) {
          try {
            const dim = imageSize(readFileSync(resolve(process.cwd(), 'public' + src)))
            if (dim.width && dim.height) {
              token.attrSet('width', String(dim.width))
              token.attrSet('height', String(dim.height))
            }
          } catch {
            /* 读不到尺寸就只加 lazy */
          }
          token.attrSet('loading', 'lazy')
          token.attrSet('decoding', 'async')
        }
        return imageOpen(tokens, idx, options, env, self)
      }
    },
  },

  title: 'SQL Visualizer',
  description: siteDescription,

  // 默认语言
  lang: 'zh-CN',

  // 主题：保留右上角亮暗切换，但首次访问一律亮色，不跟随系统 prefers-color-scheme。
  // 注意不能用 'switch'——它不是 VitePress 的合法取值，会被当成「真值 + 非 dark」处理，
  // 客户端 initialValue 落成 'auto'：首屏脚本先渲染亮色，水合后系统是暗色就翻成暗色（闪一下）。
  // 传对象形式时 initialValue 会覆盖 VitePress 的默认 'auto'，首屏脚本与客户端都取 'light'，不闪。
  appearance: { initialValue: 'light' },

  // 自定义 head
  head: [
    // 老访客一次性迁移：旧配置把默认值 'auto' 写进了 localStorage，会盖过上面的 'light'
    // 默认、继续跟随系统暗色。本脚本排在 VitePress 的 check-dark-mode 之前执行，只跑一次
    // （靠 flag 键去重）：把残留的 'auto' 改写成 'light'，手动切过暗色的 'dark' 不受影响。
    // 只跑一次是必须的——@vueuse 的 useDark 在「切换目标 == 系统偏好」时会存 'auto'，
    // 那种 'auto' 是用户的显式选择，不能每次加载都被抹成亮色。
    ['script', {}, `;(()=>{try{const k='vitepress-theme-appearance',f='vitepress-theme-light-default-v1';if(!localStorage.getItem(f)){if(localStorage.getItem(k)==='auto')localStorage.setItem(k,'light');localStorage.setItem(f,'1')}}catch(e){}})()`],
    ['link', { rel: 'icon', href: '/favicon.ico', sizes: '48x48', type: 'image/x-icon' }],
    ['link', { rel: 'icon', href: '/favicon-96.png', sizes: '96x96', type: 'image/png' }],
    ['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'SQL Visualizer' }],
    // 2026-11-21 主控修正口径：og:title 与中文首页 title 同形态（品牌词前置 + 描述段带词）
    ['meta', { property: 'og:title', content: 'SQL Visualizer — IntelliJ IDEA 的 MyBatis / JPA SQL 预览与调试插件' }],
    ['meta', { property: 'og:description', content: siteDescription }],
    ['meta', { property: 'og:url', content: 'https://sql-visualizer.jvtools.cn/' }],
    ['meta', { property: 'og:locale', content: 'zh_CN' }],
    ['meta', { property: 'og:locale:alternate', content: 'en_US' }],
    ['meta', { property: 'og:image', content: 'https://sql-visualizer.jvtools.cn/og-image.png' }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: 'https://sql-visualizer.jvtools.cn/og-image.png' }],
    // RSS 自动发现（feed.xml 由 CF Pages Functions 输出）
    ['link', { rel: 'alternate', type: 'application/rss+xml', title: 'SQL Visualizer Updates', href: 'https://sql-visualizer.jvtools.cn/feed.xml' }],
    ['script', { type: 'application/ld+json' }, safeJsonLd({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      'name': ORG_NAME,
      'description': 'IntelliJ IDEA 的 SQL 调试插件：静态预览 MyBatis-Plus Wrapper、XML/注解、JPA/HQL 的最终 SQL，运行期捕获真实参数与耗时，支持 EXPLAIN 执行计划与 SQL 反向转 Java 代码。',
      'url': SITEMAP_BASE,
      'inLanguage': ['zh-CN', 'en'],
      'publisher': {
        '@type': 'Organization',
        'name': ORG_NAME,
        'url': SITEMAP_BASE
      }
    })],
    ['script', { type: 'application/ld+json' }, safeJsonLd({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      'name': 'MyBatis SQL Visualizer',
      // 2026-11-21 主控修正：alternateName 收窄为当前品牌词；旧全名形态由 GitHub 仓库
      // homepage 外链传给引擎，旧名检索量趋零不再进实体（避免实体噪音）
      'alternateName': ['SQL Visualizer'],
      'applicationCategory': 'DeveloperApplication',
      'operatingSystem': 'Windows, macOS, Linux',
      'description': 'IntelliJ IDEA 插件：MyBatis-Plus / MPJ / JPA / Hibernate 的 SQL 调试利器',
      'url': SITEMAP_BASE,
      'softwareVersion': pluginVersion,
      'downloadUrl': MARKETPLACE_URL,
      'sameAs': [MARKETPLACE_URL, GITHUB_URL, GITEE_URL],
      'author': {
        '@type': 'Person',
        'name': AUTHOR_NAME
      },
      'featureList': [
        'Wrapper chain to SQL live preview',
        'XML / annotation / HQL dynamic SQL preview',
        'Real EXPLAIN execution plans',
        '.hbm.xml named query preview',
        'SQL to Java reverse conversion',
        'Runtime SQL capture with real parameters and durations',
        'Slow-query highlighting with static performance advice',
        'Jump from a captured SQL back to its source line',
        'Call-stack popup with click-a-frame-to-jump',
        'JPA / Hibernate derived query and CRUD preview',
        'MPJ join query live preview',
        '15-dialect pagination rendering',
        '12 MCP tools (11 functional read-only + 1 always returning unsupported)'
      ],
      'offers': {
        '@type': 'Offer',
        'price': '0',
        'priceCurrency': 'USD'
      }
    })]
  ],

  // 按页面覆盖逐页 OG / Twitter Card、注入 hreflang / canonical 与内页结构化数据。
  // VitePress 1.6.4 的 mergeHead 对 meta 按「首个属性键值」去重后追加 curr，
  // 因此返回同 property/name 的 meta 会替换 head 里的站点级常量，而不是追加重复条目。
  // title / description 直接取自 TransformContext：与 VitePress 渲染 <title> /
  // <meta name="description"> 的口径完全一致（description 优先 frontmatter，回退站点描述）。
  transformHead({ pageData, title, description }) {
    const base = SITEMAP_BASE
    if (!pageData.relativePath) return
    const clean = pageData.relativePath
      .replace(/(^|\/)index\.md$/, '$1')
      .replace(/\.md$/, '')
    const path = '/' + clean
    const isEn = path.startsWith('/en/')
    const zhPath = isEn ? path.replace(/^\/en/, '') || '/' : path
    const enPath = isEn ? path : path === '/' ? '/en/' : `/en${path}`
    const canonical = base + (isEn ? enPath : zhPath)
    const lang = isEn ? 'en-US' : 'zh-CN'

    const head: HeadConfig[] = [
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { property: 'og:url', content: canonical }],
      ['meta', { name: 'twitter:title', content: title }],
      ['meta', { name: 'twitter:description', content: description }],
      ['link', { rel: 'canonical', href: canonical }],
      ['link', { rel: 'alternate', hreflang: 'zh-CN', href: base + zhPath }],
      ['link', { rel: 'alternate', hreflang: 'en-US', href: base + enPath }],
      ['link', { rel: 'alternate', hreflang: 'x-default', href: base + zhPath }]
    ]

    // 首页（中英两版）不加面包屑与 TechArticle
    const isHome = zhPath === '/' && (path === '/' || path === '/en' || path === '/en/')
    if (!isHome) {
      const labels = SECTION_LABELS[isEn ? 'en' : 'zh'] as Record<string, string>
      const sectionKey = zhPath.split('/')[1] || ''
      const sectionName = labels[sectionKey]
      const homeUrl = base + (isEn ? '/en/' : '/')
      const items: Record<string, unknown>[] = [
        { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : '首页', item: homeUrl }
      ]
      if (sectionName) {
        items.push({
          '@type': 'ListItem',
          position: items.length + 1,
          name: sectionName,
          item: homeUrl + sectionKey + '/'
        })
      }
      items.push({ '@type': 'ListItem', position: items.length + 1, name: title, item: canonical })

      head.push(
        ['script', { type: 'application/ld+json' }, safeJsonLd({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: items
        })],
        ['script', { type: 'application/ld+json' }, safeJsonLd({
          '@context': 'https://schema.org',
          '@type': 'TechArticle',
          headline: title,
          description,
          inLanguage: lang,
          dateModified: pageDateModified(pageData.relativePath, pageData.lastUpdated),
          mainEntityOfPage: canonical,
          author: { '@type': 'Person', name: AUTHOR_NAME },
          publisher: {
            '@type': 'Organization',
            name: ORG_NAME,
            url: base
          }
        })]
      )
    }
    return head
  },

  // 开发服务器代理：/api/changelog → JetBrains Marketplace
  vite: {
    // 构建产物生成 llms.txt / llms-full.txt（AI 搜索友好）
    // docs/ 已由根级 srcExclude 排除在构建之外（不再出页面），这里保留 ignoreFiles 兜底，
    // 防止有人临时改动 srcExclude 时内部文档混进 llms 索引。
    // ignoreFiles 为 minimatch 模式，匹配相对 srcDir 的路径；`docs/**` 递归排除 docs/ 下所有层级文件
    plugins: [pagefindDevAssets(), llmstxt({
      ignoreFiles: ['docs/**', 'tmp/**'],
      // llms.txt / llms-full.txt 的链接一律绝对化，便于 AI 抓取器直接解析
      domain: 'https://sql-visualizer.jvtools.cn'
    })],
    server: {
      // 本地 dev 关闭 HMR 错误遮罩：缺静的 GIF（录制中）触发 import-analysis 全遮罩，妨碍调试与页面验收
      hmr: { overlay: false },
      proxy: {
        '/api/changelog': {
          target: 'https://plugins.jetbrains.com/api/plugins/33633/updates',
          changeOrigin: true,
          rewrite: (path) => path.replace(new RegExp('^/api/changelog'), ''),
          configure: (proxy) => {
            proxy.on('proxyRes', (proxyRes, req, res) => {
              proxyRes.headers['Access-Control-Allow-Origin'] = '*'
              proxyRes.headers['Cache-Control'] = 'public, max-age=3600'
            })
          }
        },
        '/api/v1': {
          // 本地联调可指向 sql-visualizer-admin 的 mock：FEEDBACK_API_TARGET=http://localhost:8787 npx vitepress dev
          target: process.env.FEEDBACK_API_TARGET || 'https://sql-visualizer-admin.3064597532.workers.dev',
          changeOrigin: true
        }
      }
    }
  },

  // 国际化
  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-CN',
      title: 'SQL Visualizer',
      description:
        'IntelliJ IDEA 插件：MyBatis-Plus / MyBatis-Plus-Join / JPA / Hibernate 的 SQL 调试利器',
      themeConfig: {
        nav: [
          { text: '安装', link: 'https://plugins.jetbrains.com/plugin/33633-mybatis-sql-visualizer' },
          { text: '首页', link: '/' },
          { text: '功能详解', link: '/features/wrapper-preview' },
          { text: '使用指南', link: '/guide/getting-started' },
          { text: '需求池', link: '/about/feedback' },
          { text: 'Bug 悬赏', link: '/about/bounty' },
          { text: '开发实时看板', link: '/about/dev-board' },
          { text: '关于', link: '/about/' }
        ],
        sidebar: {
          '/features/': {
            text: '功能详解',
            items: [
              { text: 'Wrapper → SQL 预览', link: '/features/wrapper-preview' },
              { text: 'XML / HQL 动态 SQL 预览', link: '/features/xml-preview' },
              { text: 'iBatis 2.x SQL 预览与跳转', link: '/features/ibatis-preview' },
              { text: 'JPA / Hibernate SQL 预览', link: '/features/jpa-preview' },
              { text: '注解 SQL 预览', link: '/features/annotation-preview' },
              { text: 'SQL 反向转成 Wrapper 代码', link: '/features/sql-to-java' },
              { text: '独立 SQL 预览工作台', link: '/features/sql-preview-workbench' },
              { text: 'SQL 日志问号自动填参数', link: '/features/sql-log' },
              { text: '批量操作参数面板', link: '/features/batch-operation' },
              { text: '根据实体类 / 表生成 INSERT 语句', link: '/features/crud-sql' },
              { text: '数据库方言支持矩阵', link: '/features/dialect-support' },
              { text: 'SQL 代码补全', link: '/features/code-completion' },
              { text: 'MCP Server 工具', link: '/features/mcp' }
            ]
          },
          '/guide/': {
            text: '使用指南',
            items: [
              { text: '快速开始', link: '/guide/getting-started' },
              { text: '配置详解', link: '/guide/configuration' },
              { text: '快捷键速查', link: '/guide/shortcuts' },
              { text: '版本兼容', link: '/guide/compatibility' },
              { text: '内网与离线环境', link: '/guide/offline' },
              { text: '为什么选择 SQL Visualizer', link: '/guide/comparison' },
              { text: 'MyBatis SQL 调试方案对比', link: '/guide/compare-sql-tools' },
              { text: '怎么看 MyBatis 最终执行的 SQL', link: '/guide/view-final-sql' },
              { text: '常见问题 FAQ', link: '/guide/faq' },
              { text: 'MyBatis 日志里的问号怎么变成真实参数', link: '/guide/mybatis-log-params' },
              { text: '不用 p6spy，怎么看到带真实参数的完整 SQL', link: '/guide/without-p6spy' }
            ]
          },
          '/about/': {
            text: '关于',
            items: [
              { text: '作者 & 联系', link: '/about/' },
              { text: '更新日志', link: '/about/changelog' },
              { text: '开发路线', link: '/about/roadmap' },
              { text: '开发实时看板', link: '/about/dev-board' },
              { text: '需求反馈池', link: '/about/feedback' },
              { text: 'Bug 悬赏', link: '/about/bounty' },
              { text: '友情推荐', link: '/about/friends' },
              { text: '支持与赞助', link: '/about/support' },
              { text: '隐私说明', link: '/about/privacy' }
            ]
          }
        },
        footer: {
          message: '基于 Apache-2.0 协议开源发布',
          copyright: 'Copyright © 2026-present SongRenShuo'
        },
        outline: {
          level: [2, 3],
          label: '页面导航'
        },
        returnToTopLabel: '回到顶部',
        docFooter: {
          prev: '上一篇',
          next: '下一篇'
        },
        lastUpdated: {
          text: '最后更新于',
          formatOptions: {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
            timeZone: 'Asia/Shanghai',
            forceLocale: true
          }
        }
      }
    },
    en: {
      label: 'English',
      lang: 'en-US',
      // 2026-11-21 与插件端新 Marketplace 展示名对齐（B1 案）：英文页 title 后缀带全名，
      // 中文侧品牌资产（title / og:title / WebSite JSON-LD）保持不动
      title: 'MyBatis SQL Visualizer',
      description:
        'IntelliJ IDEA plugin: SQL debugging companion for MyBatis-Plus / MyBatis-Plus-Join / JPA / Hibernate — live SQL preview of Wrapper chains and XML/annotation/HQL dynamic SQL (incl. MPJ joins), real EXPLAIN execution plans, runtime capture of real parameters and durations with slow-query highlighting, log-to-source navigation, SQL-to-Java reverse conversion, and MCP Server tools.',
      themeConfig: {
        nav: [
          { text: 'Install', link: 'https://plugins.jetbrains.com/plugin/33633-mybatis-sql-visualizer' },
          { text: 'Home', link: '/en/' },
          { text: 'Features', link: '/en/features/wrapper-preview' },
          { text: 'Guide', link: '/en/guide/getting-started' },
          { text: 'Feedback', link: '/en/about/feedback' },
          { text: 'Bug Bounty', link: '/en/about/bounty' },
          { text: 'Dev Board', link: '/en/about/dev-board' },
          { text: 'About', link: '/en/about/' }
        ],
        sidebar: {
          '/en/features/': {
            text: 'Features',
            items: [
              { text: 'Wrapper → SQL Preview', link: '/en/features/wrapper-preview' },
              { text: 'XML / HQL Dynamic SQL Preview', link: '/en/features/xml-preview' },
              { text: 'iBatis 2.x SQL Preview & Navigation', link: '/en/features/ibatis-preview' },
              { text: 'JPA / Hibernate SQL Preview', link: '/en/features/jpa-preview' },
              { text: 'Annotation SQL Preview', link: '/en/features/annotation-preview' },
              { text: 'SQL to Wrapper Code', link: '/en/features/sql-to-java' },
              { text: 'Standalone SQL Preview Workbench', link: '/en/features/sql-preview-workbench' },
              { text: 'SQL Log: Fill Question Marks With Params', link: '/en/features/sql-log' },
              { text: 'Batch Operation Panel', link: '/en/features/batch-operation' },
              { text: 'Generate INSERT Statements from Entity Classes / Tables', link: '/en/features/crud-sql' },
              { text: 'Dialect Support Matrix', link: '/en/features/dialect-support' },
              { text: 'SQL Code Completion', link: '/en/features/code-completion' },
              { text: 'MCP Server Tools', link: '/en/features/mcp' }
            ]
          },
          '/en/guide/': {
            text: 'Guide',
            items: [
              { text: 'Getting Started', link: '/en/guide/getting-started' },
              { text: 'Configuration', link: '/en/guide/configuration' },
              { text: 'Shortcuts', link: '/en/guide/shortcuts' },
              { text: 'Compatibility', link: '/en/guide/compatibility' },
              { text: 'Offline & Intranet', link: '/en/guide/offline' },
              { text: 'Why SQL Visualizer', link: '/en/guide/comparison' },
              { text: 'Compare MyBatis SQL Debugging Plugins', link: '/en/guide/compare-sql-tools' },
              { text: 'How to see the SQL MyBatis actually runs', link: '/en/guide/view-final-sql' },
              { text: 'FAQ', link: '/en/guide/faq' },
              { text: 'Turning the ? marks in MyBatis logs into real parameters', link: '/en/guide/mybatis-log-params' },
              { text: 'Seeing complete SQL with real parameters without p6spy', link: '/en/guide/without-p6spy' }
            ]
          },
          '/en/about/': {
            text: 'About',
            items: [
              { text: 'Author & Contact', link: '/en/about/' },
              { text: 'Changelog', link: '/en/about/changelog' },
              { text: 'Roadmap', link: '/en/about/roadmap' },
              { text: 'Dev Board', link: '/en/about/dev-board' },
              { text: 'Feedback Pool', link: '/en/about/feedback' },
              { text: 'Bug Bounty', link: '/en/about/bounty' },
              { text: 'Friend Recommendations', link: '/en/about/friends' },
              { text: 'Support & Sponsor', link: '/en/about/support' },
              { text: 'Privacy', link: '/en/about/privacy' }
            ]
          }
        },
        footer: {
          message: 'Released under the Apache-2.0 License',
          copyright: 'Copyright © 2026-present SongRenShuo'
        },
        outline: {
          level: [2, 3],
          label: 'On this page'
        },
        docFooter: {
          prev: 'Previous',
          next: 'Next'
        },
        lastUpdated: {
          text: 'Last updated',
          formatOptions: {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
            timeZone: 'Asia/Shanghai',
            forceLocale: true
          }
        }
      }
    }
  },

  // 主题配置（全局共享）
  themeConfig: {
    // 2026-11-23：导航 logo 的 alt 见下方 buildEnd 的 transformHtml——
    // VitePress 1.6.4 的 themeConfig.logo 对象形式（light/dark/alt）实测不渲染 alt，
    // 即使 light+dark 都给全，产物仍是 alt=""。故回退成字符串，alt 在构建期注入。
    logo: '/logo.svg',

    socialLinks: [],

    // 外部链接
    externalLinkIcon: true
  },

  // sitemap：T-SitemapOptimization 路线 A（x-default / W3C 日期 / 图片内容 / 稳定排序）
  sitemap: {
    hostname: 'https://sql-visualizer.jvtools.cn',
    // SitemapStream 默认会把 'YYYY-MM-DD' 重新展开为 ISO 毫秒串；date-only 让归一后的日期原样输出
    lastmodDateOnly: true,
    transformItems: optimizeSitemapItems
  }
})
