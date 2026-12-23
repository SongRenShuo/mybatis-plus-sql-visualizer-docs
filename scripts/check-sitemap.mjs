// 构建期 sitemap 门禁（T-SitemapOptimization P0-3 / P1-4）
//
// 对 .vitepress/dist/sitemap.xml 做一致性断言并打印量化摘要，任一失败退出码 1：
//   1. <loc> 集合 == 公开 .md 路由集合（srcExclude: ['docs/**','tmp/**','README.md']）
//   2. 每条 <loc> == 对应产物 HTML 的 <link rel="canonical">
//   3. 每条 <url> 的 xhtml:link 集合 == 对应 HTML 的 rel="alternate" 集合（含 x-default）
//   4. <lastmod> 存在、W3C 日期 YYYY-MM-DD、不晚于构建日
//   5. <image:loc> 全为本域绝对 URL 且对应 public/ 资源存在、每页 ≤20、无重复
//   6. 根元素仅 sitemap/0.9 + xhtml + image 三个命名空间
import { existsSync, readFileSync, statSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const distDir = resolve(repoRoot, '.vitepress/dist')
const publicDir = resolve(repoRoot, 'public')
const sitemapPath = resolve(distDir, 'sitemap.xml')
const SITE_BASE = 'https://sql-visualizer.jvtools.cn'
const MAX_IMAGES_PER_PAGE = 8
const MAX_IMAGE_TITLE_LEN = 60
const TODAY = new Date().toISOString().slice(0, 10)

const EXPECTED_NS = {
  xmlns: 'http://www.sitemaps.org/schemas/sitemap/0.9',
  'xmlns:xhtml': 'http://www.w3.org/1999/xhtml',
  'xmlns:image': 'http://www.google.com/schemas/sitemap-image/1.1'
}

const ATTR_RE = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g
const TOKEN_RE = /<\?[\s\S]*?\?>|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))*\s*)(\/?)>|([^<]+)/g

function parseAttrs(text) {
  const attrs = {}
  for (const m of text.matchAll(ATTR_RE)) {
    attrs[m[1]] = m[2] ?? m[3] ?? m[4] ?? ''
  }
  return attrs
}

// 轻量 XML 解析：只用于本仓构建产出的合法 XML，校验标签闭合与嵌套
function parseXml(xml) {
  const root = { name: '', attrs: {}, children: [] }
  const stack = [root]
  TOKEN_RE.lastIndex = 0
  let m
  while ((m = TOKEN_RE.exec(xml))) {
    if (m[1] !== undefined) {
      if (stack.length === 1 || stack[stack.length - 1].name !== m[1]) {
        throw new Error(`XML 闭合标签不匹配：</${m[1]}>`)
      }
      stack.pop()
    } else if (m[2] !== undefined) {
      const node = { name: m[2], attrs: parseAttrs(m[3]), children: [] }
      stack[stack.length - 1].children.push(node)
      if (!m[4]) stack.push(node)
    } else if (m[5] && m[5].trim()) {
      stack[stack.length - 1].children.push({ text: m[5].trim() })
    }
  }
  if (stack.length !== 1) throw new Error('XML 存在未闭合标签')
  return root.children.find((c) => c.name === 'urlset') ?? root
}

function decodeXmlEntities(text) {
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
}

const textOf = (node) => decodeXmlEntities((node?.children ?? []).filter((c) => c.text !== undefined).map((c) => c.text).join(''))
const childrenOf = (node, name) => (node?.children ?? []).filter((c) => c.name === name)

// 扫描公开 .md 路由，口径与 .vitepress/config.mts 的 srcExclude 一致
function collectPublicMdRoutes(dir, relBase = '', out = []) {
  const skipDirs = new Set(['.git', '.vitepress', 'node_modules', 'public', 'scripts', 'functions', 'proxy', 'dist'])
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') || skipDirs.has(entry.name) || rel === 'docs' || rel === 'tmp') continue
      collectPublicMdRoutes(resolve(dir, entry.name), rel, out)
    } else if (entry.isFile() && entry.name.endsWith('.md') && entry.name !== 'README.md') {
      out.push(rel)
    }
  }
  return out
}

function mdToRoute(file) {
  return '/' + file.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
}

function locToHtmlPath(loc) {
  const pathname = new URL(loc).pathname
  return resolve(distDir, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname + '.html'))
}

function collectHtmlLinks(html) {
  const canonical = []
  const alternates = new Map()
  for (const m of html.matchAll(/<link\b([^>]*)>/g)) {
    const attrs = parseAttrs(m[1])
    const rels = (attrs.rel || '').split(/\s+/)
    if (rels.includes('canonical')) canonical.push(attrs.href || '')
    if (rels.includes('alternate') && attrs.hreflang) alternates.set(attrs.hreflang, attrs.href || '')
  }
  return { canonical, alternates }
}

function setEquals(a, b) {
  return a.size === b.size && [...a].every((v) => b.has(v))
}

function mapEquals(a, b) {
  return a.size === b.size && [...a].every(([k, v]) => b.get(k) === v)
}

function isRealDate(ymd) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false
  const d = new Date(`${ymd}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === ymd
}

function publicAssetExists(pathname) {
  let decoded
  try { decoded = decodeURIComponent(pathname) } catch { return false }
  const file = resolve(publicDir, '.' + decoded)
  return file.startsWith(publicDir + '\\') || file.startsWith(publicDir + '/')
    ? existsSync(file) && statSync(file).isFile()
    : false
}

function main() {
  const errors = []
  const fail = (msg) => errors.push(msg)
  if (!existsSync(sitemapPath)) {
    console.error(`[check-sitemap] 缺少 ${sitemapPath}`)
    process.exit(1)
  }

  const raw = readFileSync(sitemapPath, 'utf8')
  const root = parseXml(raw)
  const urlNodes = childrenOf(root, 'url')
  const lines = raw.trimEnd().split('\n').length
  const bytes = Buffer.byteLength(raw)

  // 6) 根元素命名空间
  const actualNs = Object.fromEntries(Object.keys(root.attrs).filter((k) => k.startsWith('xmlns')).map((k) => [k, root.attrs[k]]))
  if (!setEquals(new Set(Object.keys(actualNs)), new Set(Object.keys(EXPECTED_NS)))) {
    fail(`根元素命名空间不符：${Object.keys(actualNs).join(', ')}`)
  }
  for (const [k, v] of Object.entries(EXPECTED_NS)) {
    if (actualNs[k] && actualNs[k] !== v) fail(`命名空间 ${k} 值不符：${actualNs[k]}`)
  }

  // 1) <loc> 集合 == 公开 md 路由集合
  const expectedRoutes = new Set(collectPublicMdRoutes(repoRoot).map(mdToRoute).map((r) => SITE_BASE + r))
  const locs = []
  for (const [i, urlNode] of urlNodes.entries()) {
    const locNodes = childrenOf(urlNode, 'loc')
    if (locNodes.length !== 1) {
      fail(`第 ${i + 1} 个 <url> 的 <loc> 数量为 ${locNodes.length}`)
      continue
    }
    locs.push(textOf(locNodes[0]))
  }
  const locSet = new Set(locs)
  if (locs.length !== locSet.size) fail(`<loc> 存在重复：${locs.length - locSet.size} 条`)
  for (const loc of locSet) if (!expectedRoutes.has(loc)) fail(`<loc> 多余（无对应公开 md）：${loc}`)
  for (const loc of expectedRoutes) if (!locSet.has(loc)) fail(`<loc> 缺失（有公开 md）：${loc}`)

  let canonicalMismatch = 0
  let hreflangMismatch = 0
  let lastmodInvalid = 0
  let imageErrors = 0
  let xhtmlLinks = 0
  let xDefaultCount = 0
  let imageCount = 0
  let pagesWithImages = 0
  let minLastmod = ''
  let maxLastmod = ''
  let zhCount = 0
  let enCount = 0

  for (const urlNode of urlNodes) {
    const loc = textOf(childrenOf(urlNode, 'loc')[0])
    if (!loc.startsWith(SITE_BASE + '/')) {
      fail(`<loc> 非本域绝对 URL：${loc}`)
      continue
    }
    const pathname = new URL(loc).pathname
    if (pathname.startsWith('/en/')) enCount++
    else zhCount++

    // 2) HTML canonical
    const htmlPath = locToHtmlPath(loc)
    if (!existsSync(htmlPath)) {
      fail(`<loc> 无对应产物 HTML：${htmlPath}`)
      canonicalMismatch++
      hreflangMismatch++
    } else {
      const { canonical, alternates } = collectHtmlLinks(readFileSync(htmlPath, 'utf8'))
      if (canonical.length !== 1 || canonical[0] !== loc) {
        fail(`canonical 不符：${loc} ↔ ${canonical.join(' | ') || '(无)'}`)
        canonicalMismatch++
      }
      const sitemapAlternates = new Map()
      for (const link of childrenOf(urlNode, 'xhtml:link')) {
        const { rel, hreflang, href } = link.attrs
        if (rel !== 'alternate' || !hreflang || !href) {
          fail(`xhtml:link 属性不完整：${loc} → ${JSON.stringify(link.attrs)}`)
          continue
        }
        sitemapAlternates.set(hreflang, href)
        xhtmlLinks++
        if (hreflang === 'x-default') xDefaultCount++
      }
      if (!mapEquals(sitemapAlternates, alternates)) {
        fail(`hreflang 集合不符：${loc} sitemap=${[...sitemapAlternates].join(',')} html=${[...alternates].join(',')}`)
        hreflangMismatch++
      }
    }

    // 4) lastmod
    const lastmodNodes = childrenOf(urlNode, 'lastmod')
    const lastmod = textOf(lastmodNodes[0])
    if (lastmodNodes.length !== 1 || !isRealDate(lastmod) || lastmod > TODAY) {
      fail(`lastmod 非法或晚于构建日：${loc} → ${lastmod || '(无)'}`)
      lastmodInvalid++
    } else {
      if (!minLastmod || lastmod < minLastmod) minLastmod = lastmod
      if (!maxLastmod || lastmod > maxLastmod) maxLastmod = lastmod
    }

    // 5) image 扩展
    const images = childrenOf(urlNode, 'image:image')
    if (images.length > MAX_IMAGES_PER_PAGE) {
      fail(`单页图片数超限（${images.length} > ${MAX_IMAGES_PER_PAGE}）：${loc}`)
      imageErrors++
    }
    if (images.length) pagesWithImages++
    const seenImg = new Set()
    for (const img of images) {
      const imgLoc = textOf(childrenOf(img, 'image:loc')[0])
      const imgTitle = textOf(childrenOf(img, 'image:title')[0])
      const imgCaptions = childrenOf(img, 'image:caption')
      imageCount++
      if (!imgLoc.startsWith(SITE_BASE + '/')) {
        fail(`image:loc 非本域绝对 URL：${imgLoc}`)
        imageErrors++
      } else if (!new URL(imgLoc).pathname.toLowerCase().endsWith('.gif')) {
        fail(`image:loc 非主演示 GIF：${imgLoc}`)
        imageErrors++
      } else if (!publicAssetExists(new URL(imgLoc).pathname)) {
        fail(`image:loc 对应 public/ 资源不存在：${imgLoc}`)
        imageErrors++
      }
      if (imgCaptions.length) {
        fail(`image:image 不应重复写 image:caption：${loc} → ${imgLoc}`)
        imageErrors++
      }
      if (imgTitle.length > MAX_IMAGE_TITLE_LEN) {
        fail(`image:title 超过 ${MAX_IMAGE_TITLE_LEN} 字（${imgTitle.length}）：${loc} → ${imgLoc}`)
        imageErrors++
      }
      if (seenImg.has(imgLoc)) {
        fail(`同页 image:loc 重复：${loc} → ${imgLoc}`)
        imageErrors++
      }
      seenImg.add(imgLoc)
    }
  }

  console.log('=== sitemap 门禁校验 ===')
  console.log(`URL 总数        : ${urlNodes.length}（zh ${zhCount} / en ${enCount}）`)
  console.log(`公开 md 路由    : ${expectedRoutes.size}`)
  console.log(`xhtml:link 总数 : ${xhtmlLinks}（x-default ${xDefaultCount}）`)
  console.log(`image 条目总数  : ${imageCount}（含图片页面 ${pagesWithImages}）`)
  console.log(`lastmod 区间    : ${minLastmod || '(无)'} ~ ${maxLastmod || '(无)'}（构建日 ${TODAY}）`)
  console.log(`文件规模        : ${lines} 行 / ${bytes} B`)
  console.log(`异常清单        : ${errors.length} 条`)
  console.log(`  canonical 不符: ${canonicalMismatch}`)
  console.log(`  hreflang 不符 : ${hreflangMismatch}`)
  console.log(`  lastmod 非法  : ${lastmodInvalid}`)
  console.log(`  image 异常    : ${imageErrors}`)
  if (errors.length) {
    for (const e of errors) console.error(`  ✗ ${e}`)
    console.error('[check-sitemap] 校验失败')
    process.exit(1)
  }
  console.log('[check-sitemap] 全部断言通过')
}

main()
