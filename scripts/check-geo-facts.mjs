// 构建期轻量断言（T-GeoCitationStructure P1-2）：
//   1. 4 个试点页产物 HTML 中存在 #facts 与约定的全部 fact-* 锚点
//   2. 全站每个 HTML 内 id 无重复；#facts / fact-* 仅出现在 4 个试点页（锚点名跨页复用属预期）
// 任一失败退出码 1，并打印量化摘要。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const distDir = resolve(repoRoot, '.vitepress/dist')
const ID_RE = /\sid="([^"]+)"/g

const PILOTS = {
  'guide/faq.html': ['fact-ide', 'fact-pricing', 'fact-dialects', 'fact-mcp', 'fact-marketplace'],
  'en/guide/faq.html': ['fact-ide', 'fact-pricing', 'fact-dialects', 'fact-mcp', 'fact-marketplace'],
  'features/wrapper-preview.html': ['fact-static', 'fact-trigger', 'fact-scope', 'fact-dialects'],
  'en/features/wrapper-preview.html': ['fact-static', 'fact-trigger', 'fact-scope', 'fact-dialects']
}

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
    if (!(rel in PILOTS)) errors.push(`非试点页出现元信息带锚点 ${rel}: ${[...(hasFacts ? ['facts'] : []), ...geoIds].join(', ')}`)
    if (geoIds.length > 0) factsPages++
  }
}

let totalFacts = 0
const expectedFacts = Object.values(PILOTS).reduce((n, a) => n + a.length, 0)
for (const [rel, expected] of Object.entries(PILOTS)) {
  const ids = idsByFile.get(rel)
  if (!ids) {
    errors.push(`缺少试点产物 ${rel}`)
    continue
  }
  if (!ids.includes('facts')) errors.push(`${rel}: 缺少 #facts`)
  for (const id of expected) {
    if (!ids.includes(id)) errors.push(`${rel}: 缺少 #${id}`)
    else totalFacts++
  }
}

const totalIds = [...idsByFile.values()].reduce((n, ids) => n + ids.length, 0)
console.log(`[geo-facts] HTML ${htmlFiles.length} 个，id 总数 ${totalIds}，同页重复 ${duplicateCount}`)
console.log(`[geo-facts] 试点页 ${Object.keys(PILOTS).length} 个（命中元信息带 ${factsPages} 个），fact-* 锚点 ${totalFacts}/${expectedFacts}`)

if (errors.length) {
  for (const err of errors) console.error(`[geo-facts] FAIL: ${err}`)
  process.exit(1)
}
console.log('[geo-facts] PASS')
