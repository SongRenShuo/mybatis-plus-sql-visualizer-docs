// 构建期门禁（T-GeoCitationStructure 受控扩面）：
//   1. 从 .vitepress/data/geo-facts.mjs 导入 GEO_FACTS 作为期望集
//   2. 每个映射页的 dist HTML 均有 #facts，且 fact-* 锚点的 id、数量与文本与配置一致
//   3. 全站 HTML 内同页 id 无重复；非映射页无 #facts / fact-* 锚点
// 任一失败退出码 1，并打印量化摘要。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GEO_FACTS } from '../.vitepress/data/geo-facts.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const distDir = resolve(repoRoot, '.vitepress/dist')
const ID_RE = /\sid="([^"]+)"/g
const FACT_SPAN_RE = /<span id="(fact-[^"]+)" class="geo-fact"[^>]*>[\s\S]*?<\/span>\s*([^<]*)<\/span>/g

function decodeHtml(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
}

function routeToHtml(route) {
  const clean = route.replace(/^\//, '')
  return clean.endsWith('/') ? `${clean}index.html` : `${clean}.html`
}

const EXPECTED = new Map(
  Object.entries(GEO_FACTS).map(([route, facts]) => [routeToHtml(route), facts])
)

function collectHtml(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) collectHtml(full, out)
    else if (entry.isFile() && entry.name.endsWith('.html')) out.push(full)
  }
  return out
}

const errors = []
if (!existsSync(distDir)) {
  console.error('[geo-facts] 缺少构建产物 .vitepress/dist')
  process.exit(1)
}

const htmlFiles = collectHtml(distDir)
const idsByFile = new Map()
let duplicateCount = 0
let factsPages = 0

for (const file of htmlFiles) {
  const rel = relative(distDir, file).replace(/\\/g, '/')
  const html = readFileSync(file, 'utf8')
  const ids = [...html.matchAll(ID_RE)].map((m) => m[1])
  idsByFile.set(rel, ids)

  const seen = new Set()
  for (const id of ids) {
    if (seen.has(id)) {
      duplicateCount++
      errors.push(`${rel}: 重复 id="${id}"`)
    }
    seen.add(id)
  }

  const hasFacts = seen.has('facts')
  const geoIds = [...seen].filter((id) => id.startsWith('fact-'))
  if (hasFacts || geoIds.length) {
    if (!EXPECTED.has(rel)) {
      errors.push(`非映射页出现元信息带锚点 ${rel}: ${[...(hasFacts ? ['facts'] : []), ...geoIds].join(', ')}`)
    }
    else if (hasFacts || geoIds.length > 0) factsPages++
  }
}

let totalFacts = 0
const expectedFacts = [...EXPECTED.values()].reduce((n, a) => n + a.length, 0)
for (const [rel, expected] of EXPECTED) {
  const ids = idsByFile.get(rel)
  if (!ids) {
    errors.push(`缺少映射页产物 ${rel}`)
    continue
  }
  if (!ids.includes('facts')) errors.push(`${rel}: 缺少 #facts`)

  const html = readFileSync(join(distDir, rel), 'utf8')
  const rendered = new Map([...html.matchAll(FACT_SPAN_RE)].map((m) => [m[1], decodeHtml(m[2])]))
  const renderedIds = [...rendered.keys()]
  const expectedIds = expected.map((f) => f.id)
  if (new Set(expectedIds).size !== expectedIds.length) errors.push(`${rel}: 配置内 fact-* id 重复`)
  if (renderedIds.length !== expectedIds.length) {
    errors.push(`${rel}: fact-* 数量 ${renderedIds.length} ≠ 配置 ${expectedIds.length}`)
  }
  for (const { id, text } of expected) {
    if (!ids.includes(id)) {
      errors.push(`${rel}: 缺少 #${id}`)
      continue
    }
    if (rendered.get(id) !== text) errors.push(`${rel}: #${id} 文本 "${rendered.get(id)}" ≠ 配置 "${text}"`)
    else totalFacts++
  }
}

const totalIds = [...idsByFile.values()].reduce((n, ids) => n + ids.length, 0)
console.log(`[geo-facts] HTML ${htmlFiles.length} 个，id 总数 ${totalIds}，同页重复 ${duplicateCount}`)
console.log(`[geo-facts] 映射页 ${EXPECTED.size} 个（命中元信息带 ${factsPages} 个），fact-* 锚点 ${totalFacts}/${expectedFacts}`)

if (errors.length) {
  for (const err of errors) console.error(`[geo-facts] FAIL: ${err}`)
  process.exit(1)
}
console.log('[geo-facts] PASS')
